#!/bin/sh
# Cuts the deck's crops from the 2x app captures in site/assets/screens/ (ImageMagick).
# Run from the repo root after recapturing the screens: sh launch/tools/crops.sh
# step-* are 4:3 for slide 5 (padded with the app's paper colour so nothing is cut through);
# today-body is slide 8; *-body are the small tiles; party-address and pottery-flyer come from the sample screenshots.
set -e
A=launch/site/assets
for t in light dark; do
  if [ $t = light ]; then bg='#FBFAF7'; else bg='#17151D'; fi
  convert $A/screens/rooms-phone-$t.png -crop 780x1257+0+313 +repage -strip $A/crops/rooms-body-$t.png
  convert $A/screens/act-phone-$t.png -crop 780x640+0+290 +repage -strip $A/crops/act-body-$t.png
  convert $A/screens/remind-phone-$t.png -crop 780x550+0+195 +repage -strip $A/crops/remind-body-$t.png
  convert $A/screens/today-phone-$t.png -crop 780x980+0+200 +repage -strip $A/crops/today-body-$t.png
  convert $A/screens/rooms-phone-$t.png -crop 780x720+0+293 +repage -background "$bg" -gravity center -extent 960x720 -strip $A/crops/step-rooms-$t.png
  convert $A/screens/act-phone-$t.png -crop 780x640+0+290 +repage -background "$bg" -gravity center -extent 854x640 -strip $A/crops/step-act-$t.png
done
convert $A/crops/party-address.jpg -crop 700x525+0+62 +repage -strip -quality 85 $A/crops/step-pick.jpg
echo crops done
