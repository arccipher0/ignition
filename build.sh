set -eu
mkdir -p dist
node verify.cjs
node score.cjs
ffmpeg -loglevel error -y -f s16le -ar 48000 -ac 2 -i music.pcm -af "aresample=192000:filter_size=64,alimiter=limit=0.612:attack=4:release=75:level=0:latency=1,aresample=48000:filter_size=64,volume=-0.6dB,apad,atrim=end_sample=1536000" -c:a aac -b:a 320k -movflags +faststart music.m4a
node_modules/.bin/esbuild main.js --bundle --outfile=bundle.js
node_modules/.bin/esbuild interactive.js --bundle --minify --outfile=app.js
node offline.cjs
