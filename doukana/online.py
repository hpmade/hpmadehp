"""Game relay with temporary rooms and persistent private garages."""
from contextlib import closing
import hashlib
import secrets
import sqlite3
import argparse
import json
import ipaddress
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
import socket
import subprocess
import sys
import threading
import time
import webbrowser

GAME = Path(__file__).with_name("sIOkAzE city.html").read_bytes().replace(b'<html lang="ja">', b'<html lang="ja" data-relay="lan">', 1)
rooms = {}
lock = threading.Lock()
start = time.monotonic()
ttl = 15
registrations = {}
garage_db = Path(os.environ.get('SHIOKAZE_GARAGE_DB', Path.home() / '.shiokaze' / 'garage.sqlite3'))

# One random access key per garage. Only its digest is kept on disk.
def garage_request(data, address):
    action = data['action']
    if action == 'create':
        with lock:
            now = time.monotonic()
            if len(registrations) >= 1024:
                for ip in list(registrations):
                    if now - registrations[ip] > 10:
                        del registrations[ip]
            if len(registrations) >= 1024 or now - registrations.get(address, -100) < 10:
                return 429, {}
            registrations[address] = now
        key = secrets.token_urlsafe(24)
    else:
        key = data['key']
        if not re.fullmatch('[a-zA-Z0-9_-]{32}', key):
            return 401, {}
    owner = hashlib.sha256(key.encode()).digest()
    garage_db.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with closing(sqlite3.connect(garage_db, timeout=4)) as db, db:
        db.execute('CREATE TABLE IF NOT EXISTS owners (owner BLOB PRIMARY KEY)')
        db.execute('''CREATE TABLE IF NOT EXISTS vehicles (
            owner BLOB, car INTEGER, revision INTEGER, design TEXT, modified INTEGER,
            PRIMARY KEY(owner,car))''')
        if action == 'create':
            db.execute('INSERT INTO owners VALUES (?)', (owner,))
            return 201, dict(key=key, vehicles=[])
        if not db.execute('SELECT 1 FROM owners WHERE owner=?', (owner,)).fetchone():
            return 401, {}
        if action == 'save':
            car, rev, design = data['car'], data['revision'], data['design']
            if (type(car) is not int or not 0 <= car <= 80 or type(rev) is not int
                    or not 0 <= rev < 2**31 or not isinstance(design, dict)
                    or not 1 <= len(design) <= 96 or any(
                        not re.fullmatch('[a-zA-Z0-9]{1,30}', k)
                        or not isinstance(v, str) or len(v) > 32 for k,v in design.items())):
                raise ValueError
            args = (json.dumps(design), int(time.time()), owner, car)
            if rev == 0:
                changed = db.execute('INSERT OR IGNORE INTO vehicles(design,modified,owner,car,revision) VALUES (?,?,?,?,1)', args)
            else:
                changed = db.execute('UPDATE vehicles SET design=?,modified=?,revision=revision+1 WHERE owner=? AND car=? AND revision=?', args+(rev,))
            if not changed.rowcount:
                return 409, {}
        elif action != 'list':
            raise ValueError
        rows = db.execute('SELECT car,revision,design,modified FROM vehicles WHERE owner=? ORDER BY modified DESC', (owner,))
        return 200, dict(vehicles=[dict(car=i,revision=r,design=json.loads(d),modified=t) for i,r,d,t in rows])




def validate(state):
    if not isinstance(state, dict):
        raise ValueError
    clean = {}
    for key, limit in dict(x=3000, z=3000, a=1e6, lift=200, steps=1e12, gait=3, brake=5).items():
        value = state[key]
        if type(value) not in (int, float) or not -limit <= value <= limit:
            raise ValueError
        clean[key] = value
    run = state.get('run', 0)
    if type(run) not in (float, int) or not 0 <= run <= 1:
        raise ValueError
    clean['run'] = run
    if type(state['car']) is not int or not 0 <= state['car'] <= 80:
        raise ValueError
    for key, pattern in dict(scene=r'street|garage|cab|(?:shop|loop|metro)[0-7](?:/[1-3])?',
                             paint=r'#[0-9a-fA-F]{6}', name=r'[^\x00-\x1f\x7f]{1,12}').items():
        if not re.fullmatch(pattern, state[key]):
            raise ValueError
        clean[key] = state[key]
    clean.update(car=state['car'], walk=bool(state['walk']), under=bool(state['under']), deck=bool(state.get('deck')))
    chat = state.get('chat', [])
    if not isinstance(chat, list) or len(chat) > 4:
        raise ValueError
    clean['chat'] = []
    for item in chat:
        if not isinstance(item, dict) or not re.fullmatch(r'[a-f0-9]{12}-[0-9]{1,12}', item['id']) or not re.fullmatch(r'[^\x00-\x1f]{1,90}', item['text']):
            raise ValueError
        clean['chat'].append(dict(id=item['id'], text=item['text']))
    race = state.get('race')
    if race is not None:
        if not isinstance(race, dict) or type(race['course']) is not int or not 0 <= race['course'] <= 2:
            raise ValueError
        clean['race'] = dict(course=race['course'])
        for field in ('start', 'finish', 'progress'):
            if type(race[field]) not in (int, float) or not abs(race[field]) < 1e9:
                raise ValueError
            clean['race'][field] = race[field]
    return clean


def expire(now):
    for code, members in list(rooms.items()):
        for key, member in list(members.items()):
            if now - member[0] > ttl:
                del members[key]
        if not members:
            del rooms[code]


def sync(data):
    code, key = data['code'], data['key']
    if not isinstance(code, str) or not 4 <= len(code) <= 48 or not re.fullmatch('[a-f0-9]{32}', key):
        raise ValueError
    leaving = data.get('leave') is True
    if not leaving:
        state = validate(data['state'])
    with lock:
        now = time.monotonic()
        members = rooms.get(code)
        if leaving:
            if members:
                members.pop(key, None)
                if not members:
                    del rooms[code]
            return 200, {}
        if members is None:
            if len(rooms) >= 64:
                return 503, {}
            members = rooms[code] = {}
        if key not in members:
            if len(members) >= 8:
                return 409, {}
            slot = next(i for i in range(8) if all(m[1] != i for m in members.values()))
        else:
            slot = members[key][1]
        members[key] = (now, slot, state)
        peers = [dict(s, slot=i) for k, (_, i, s) in members.items() if k != key]
        return 200, dict(slot=slot, peers=peers, clock=now-start)


class Relay(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def setup(self):
        super().setup()
        self.connection.settimeout(10)

    def log_message(self, *args):
        pass

    def reply(self, status, body=b'', mime='application/json'):
        self.send_response(status)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.split('?')[0] not in ('/', '/index.html'):
            return self.reply(404)
        self.reply(200, GAME, 'text/html; charset=utf-8')

    def do_POST(self):
        try:
            size = int(self.headers['Content-Length'])
            if self.path == '/garage':
                if not 0 < size <= 8192 or self.headers.get_content_type() != 'application/json':
                    raise ValueError
                data = json.loads(self.rfile.read(size))
                status, result = garage_request(data, self.client_address[0])
                return self.reply(status, json.dumps(result).encode())
            if self.path != '/sync' or not 0 < size <= 4096 or self.headers.get_content_type() != 'application/json':
                raise ValueError
            status, result = sync(json.loads(self.rfile.read(size)))
        except (OSError, sqlite3.Error):
            self.close_connection = True
            return self.reply(503)
        except (ValueError, TypeError, KeyError, RecursionError):
            self.close_connection = True
            return self.reply(400)
        if self.client_address[0] == '127.0.0.1' and self.headers.get('Host') in self.server.local_hosts:
            result['links'] = self.server.links
        self.reply(status, json.dumps(result).encode())


class Server(ThreadingHTTPServer):
    def service_actions(self):
        with lock:
            expire(time.monotonic())


def addresses():
    if sys.platform == 'darwin':
        info = subprocess.run(['/sbin/ifconfig'], capture_output=True, text=True)
        return set(re.findall(r'\binet (\d+\.\d+\.\d+\.\d+)', info.stdout))
    try:
        return set(socket.gethostbyname_ex(socket.gethostname())[2])
    except OSError:
        return set()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--host', default='127.0.0.1')
    parser.add_argument('--port', type=int, default=int(os.environ.get('PORT', 8765)))
    parser.add_argument('--open', action='store_true')
    args = parser.parse_args()
    with Server((args.host, args.port), Relay) as server:
        url = f'http://127.0.0.1:{args.port}/'
        print('このPCで開く', url, flush=True)
        server.links = []
        server.local_hosts = {f'127.0.0.1:{args.port}', f'localhost:{args.port}'}
        if args.host == '0.0.0.0':
            for ip in sorted(addresses()):
                addr = ipaddress.ip_address(ip)
                if addr.is_private and not addr.is_loopback and not addr.is_link_local:
                    link = f'http://{ip}:{args.port}/'
                    server.links.append(link)
                    print('同じWi-Fiの友達に送るURL', link, flush=True)
        if args.open:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
