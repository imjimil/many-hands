#!/bin/sh
# sheet.sh out cols height file... : tile screenshots into one picture
out=$1; cols=$2; h=$3; shift 3; n=$#; in=""; f=""; i=0; for x in "$@"; do in="$in -i shots/$x.png"; f="$f[$i]scale=-1:$h[v$i];"; i=$((i+1)); done
rows=$(( (n + cols - 1) / cols )); r=0; i=0; all=""
while [ $r -lt $rows ]; do row=""; c=0; while [ $c -lt $cols ] && [ $i -lt $n ]; do row="$row[v$i]"; i=$((i+1)); c=$((c+1)); done; [ $c -gt 1 ] && f="$f${row}hstack=$c[r$r];" || f="$f${row}null[r$r];"; all="$all[r$r]"; r=$((r+1)); done
[ $rows -gt 1 ] && f="$f${all}vstack=$rows" || f="$f${all}null"
ffmpeg -v error -y $in -filter_complex "$f" shots/$out.png
