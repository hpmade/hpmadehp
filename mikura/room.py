"""A temporary LAN world. Only serve the game files in FILES."""
import getpass, ipaddress, json, math, mimetypes, secrets, subprocess, threading, time
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

FILES = {'index.html','island.html','materials.js','materials.css','room.js'}
ROOT = Path(__file__).resolve().parent
LOCK = threading.Lock()

class Room:
    def __init__(self, password):
        self.password = password.encode()
        self.players = {}
        self.events = []
        self.failures = {}

    def handle(self, path, data, ip):
        now = time.monotonic()
        self.players = {k:v for k,v in self.players.items() if now-v['seen'] < 30}
        if path == '/join':
            attempts = [t for t in self.failures.get(ip, []) if now-t < 60]
            if len(attempts) >= 6:
                return 429, '1分ほど待ってから再入力してください'
            if not secrets.compare_digest(str(data.get('password','')).encode(), self.password):
                self.failures[ip] = attempts+[now]
                return 403, '合言葉が違います'
            name = data['name'].strip()
            skin = data['skin']
            if not name.isprintable() or not 1 <= len(name) <= 12 or skin not in range(4) or type(skin)!=int:
                return 400, '名前と衣装を確認してください'
            if len(self.players)>=8:
                return 409, '満員です（8人まで）'
            token = secrets.token_urlsafe(32)
            seat = next(i for i in range(8) if all(p['seat']!=i for p in self.players.values()))
            self.players[token] = dict(name=name, skin=skin, seen=now, seat=seat, pos=None, seq=0)
            return 200, dict(token=token, seat=seat, events=self.events[:])
        token = data.get('token')
        p = self.players.get(token)
        if not p:
            return 401, '接続が切れました。再入室してください'
        if path == '/leave':
            del self.players[token]
            return 200, {}
        if path != '/sync':
            return 404, '不明な操作'
        pos, rev, changes = data['pos'], data['rev'], data['changes']
        if len(pos)!=4 or not all(type(n) in (float,int) and math.isfinite(n) and abs(n)<=500001 for n in pos) or not 0<=pos[1]<=85:
            return 400, '位置エラー'
        if type(rev)!=int or not 0<=rev<=len(self.events) or len(changes)>64:
            return 400, '同期エラー'
        for row in changes:
            seq,x,y,z,m = row
            if not all(type(n)==int for n in row) or not (1<=y<64 and abs(x)<=500008 and abs(z)<=500008 and 0<=m<=521):
                return 400, 'ブロックエラー'
        for seq,x,y,z,m in changes:
            if seq>p['seq']:
                self.events.append([x,y,z,m])
                p['seq']=seq
        p.update(pos=pos,seen=now)
        others=[(v['seat'],v['name'],v['skin'],v['pos']) for k,v in self.players.items() if k!=token and v['pos']]
        return 200, dict(events=self.events[rev:],others=others)

class Handler(BaseHTTPRequestHandler):
    def reply(self, status, body, mime='application/json'):
        if not isinstance(body,bytes):
            body=json.dumps(body).encode()
        self.send_response(status)
        self.send_header('Content-Type',mime)
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Frame-Options','DENY')
        self.send_header('Content-Length',str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_request(self,*args):
        pass

    def do_GET(self):
        if self.path=='/room-info':
            return self.reply(200,{'game':'soranoha-lan-1'})
        name='index.html' if self.path=='/' else self.path[1:]
        if name not in FILES:
            return self.reply(404,'Not found')
        self.reply(200,(ROOT/name).read_bytes(),mimetypes.guess_type(name)[0])

    def do_POST(self):
        if self.headers.get('Origin')!=self.server.origin or self.headers.get_content_type()!='application/json':
            return self.reply(403,'部屋のURLから開いてください')
        try:
            length=int(self.headers['Content-Length'])
            if not 0<length<=8192:
                raise ValueError
            data=json.loads(self.rfile.read(length))
            with LOCK:
                result=self.server.room.handle(self.path,data,self.client_address[0])
        except (AttributeError,KeyError,TypeError,ValueError,OverflowError,RecursionError):
            result=400,'入力エラー'
        self.reply(*result)

if __name__=='__main__':
    ips=[]
    for line in subprocess.check_output(['/sbin/ifconfig'],text=True).splitlines():
        if line.strip().startswith('inet '):
            ip=line.split()[1]
            if any(ipaddress.ip_address(ip) in ipaddress.ip_network(net) for net in ('192.168.0.0/16','172.16.0.0/12','10.0.0.0/8')):
                ips.append(ip)
    if not ips:
        raise SystemExit('Wi-Fiに接続してから再実行してください')
    for i,ip in enumerate(ips):
        print(i+1,ip)
    host=ips[0] if len(ips)==1 else ips[int(input('Wi-Fiのアドレスの番号を入力 → '))-1]
    print('信頼できる家庭内Wi-Fi専用（HTTP・暗号化なし）。他で使っていない合言葉を設定してください。')
    password=''
    while len(password.strip())<8:
        password=getpass.getpass('部屋の合言葉（8文字以上・入力は非表示） → ')
    with ThreadingHTTPServer((host,8765),Handler) as server:
        server.room=Room(password)
        server.origin=f'http://{host}:8765'
        print('全員がこのURLを開き「Wi-Fiで遊ぶ」から参加 →',server.origin)
        print('終了は Control+C。部屋の建築も消えます。')
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
