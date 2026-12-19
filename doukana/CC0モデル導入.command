#!/bin/zsh
set -e
cd "$(dirname "$0")"
if python3 -c 'import PIL' 2>/dev/null; then
  python3 install.py
else
  python3 -m venv .venv
  .venv/bin/python -m pip install Pillow
  .venv/bin/python install.py
fi
python3 build.py
