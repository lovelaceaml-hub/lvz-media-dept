-- Study lightweight orbit. Append to base.lua. 1920x1080 / 30fps / f0–119.
-- Five different approved JPEGs. No duplicate MediaIn, masks, shadows or blur.
local specs={{'__PIC1__',__W1__,__H1__},{'__PIC2__',__W2__,__H2__},{'__PIC3__',__W3__,__H3__},{'__PIC4__',__W4__,__H4__},{'__PIC5__',__W5__,__H5__}}
local last=bg('OL_Navy',0.025,0.043,0.085,1,0,5)
local trace=bg("OrbitalInk",.29,.742,.667,1,0,-1)
local line=node("EllipseMask","OrbitalPath",0,-2)
line.Width=.611;line.Height=.366;line.Solid=0;line.BorderWidth=.002
trace:ConnectInput("EffectMask",line)
last=merge("OrbitalTrace",last,trace,1,4)
local star=bg("OrbitalDot",1,.824,.327,1,1,-1)
local pin=node("EllipseMask","OrbitalMarker",1,-2)
pin.Width=.016;pin.Height=.016;star:ConnectInput("EffectMask",pin)
local track={}
for f=0,119,2 do
 local a=math.rad(225-103*ease(f/119))
 table.insert(track,{f,.5+.3055*math.cos(a),.5+.325*math.sin(a)})
end
slide(pin,track)
last=merge("PassingMarker",last,star,2,5)
for i=1,5 do
 local s=photo('OL_Pic'..i,specs[i][1],i*2)
 local w=math.min(384/specs[i][2],239/specs[i][3])*specs[i][2]/1920
 local h=math.min(384/specs[i][2],239/specs[i][3])*specs[i][3]/1080
 local paper=matte("OL_Card"..i,.5,.5,w+.008,h+.014,.04,1,.937,.811,1,i*2,-2)
 local m=merge('OL_Tile'..i,paper,s,i*2,2)
 -- Contain the full original in a 260x168 pixel maximum box, upright.
 m.Size=math.min(384/specs[i][2],239/specs[i][3])
 local path={}
 for f=0,112,8 do
  local a=math.rad(-90+(i-1)*72-12+64*ease(f/119))
  table.insert(path,{f,0.5+(586/1920)*math.cos(a),0.5+(351/1080)*math.sin(a)})
 end
 local a=math.rad(-90+(i-1)*72+52)
 table.insert(path,{119,0.5+(586/1920)*math.cos(a),0.5+(351/1080)*math.sin(a)})
 local card=merge('OL_Move'..i,last,m,i*2,5)
 slide(card,path)
 last=card
end
local title=words('OL_Title','Together',0.081,0.5,0.55,'Avenir Next','Bold',0.97,0.90,0.75,12,10)
last=merge('OL_TitleOn',last,title,12,5)
local sub=words('OL_Sub','this year',0.063,0.5,0.437,'Baskerville','Italic',0.91,0.70,0.34,13,10)
last=merge('OL_SubOn',last,sub,13,5)
outlet():ConnectInput('Input',last)
return 'Orbit lite 120f: five original upright photos orbit an unmoving two-line title; 15 tools before outlet.'
