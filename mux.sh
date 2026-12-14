set -e
D=dist
ffmpeg -loglevel error -y -r 60 -i frames.h264 -i music.m4a -map 0:v -map 1:a -c copy -movflags +faststart -video_track_timescale 60000 -metadata title="Ignition • A twelve-cylinder score" "$D/Ignition 4K.mp4"
ffprobe -v error -show_entries stream=duration,avg_frame_rate,nb_frames,start_time,sample_rate,width,height:format=size "$D/Ignition 4K.mp4"
ffmpeg -loglevel error -y -ss 27.72 -i "$D/Ignition 4K.mp4" -frames:v 1 -q:v 1 "$D/Ignition.jpg"
ffmpeg -v warning -y -i "$D/Ignition 4K.mp4" -vf "scale=1920:1080:flags=lanczos" -c:v libx264 -threads 5 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a copy -movflags +faststart "$D/Ignition.mp4"
