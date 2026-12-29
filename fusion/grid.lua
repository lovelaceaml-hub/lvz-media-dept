-- Study. Append to base.lua. 1920x1080, 30 fps, frames 0–104.
local specs={{'__PIC1__',__W1__,__H1__},{'__PIC2__',__W2__,__H2__},{'__PIC3__',__W3__,__H3__},{'__PIC4__',__W4__,__H4__},{'__PIC5__',__W5__,__H5__},{'__PIC6__',__W6__,__H6__},{'__PIC7__',__W7__,__H7__},{'__PIC8__',__W8__,__H8__},{'__PIC9__',__W9__,__H9__}}
local last=bg('G_Navy',0.025,0.043,0.085,1,0,5)
local head=words('G_Head','THE YEAR  /  YEAR',0.035,0.19,0.935,'Avenir Next','Bold',0.95,0.83,0.59,1,8)
local hm=merge('G_HeadOn',last,head,2,5);last=hm
anim(hm,'Blend',{{0,1},{47,1},{53,0}})
local tiles={}
local tw,th=0.253,0.247
local function cover(w,h,fw,fh)
 return math.max(fw*1920/w,fh*1080/h)
end
for i=1,9 do
 local col=(i-1)%3;local row=math.floor((i-1)/3)
 local cx=0.5+(col-1)*0.30;local cy=0.5+(1-row)*0.275
 local s=photo('G_Pic'..i,specs[i][1],i*2)
 local mask=rect('G_Mask'..i,tw,th,cx,cy,0.035,i*2,-1)
 local m=merge('G_Tile'..i,last,s,i*2,5)
 m:ConnectInput('EffectMask',mask);m.Center={cx,cy};m.Size=cover(specs[i][2],specs[i][3],tw,th)
 local arrival={0,4,8,26,21,17,36,40,45}
 local a=arrival[i]
 anim(m,'Blend',{{0,0},{a+1,0},{a+5,1}})
 -- Open from a small round aperture as the light reaches each tile.
 anim(mask,'Width',{{0,0.012},{a+1,0.012},{a+5,tw}})
 anim(mask,'Height',{{0,0.0213},{a+1,0.0213},{a+5,th}})
 anim(mask,'CornerRadius',{{0,0.5},{a+1,0.5},{a+5,0.035}})
 tiles[i]={merge=m,mask=mask,cx=cx,cy=cy};last=m
end
-- A moving point opens each card in sequence. The center tile remains on top during the final move.
-- Its mask and source grow together, preserving the original aspect ratio.
local lead=tiles[5]
local lm=merge('G_Lead',last,comp:FindTool('G_Pic5'),25,5)
local lmask=rect('G_LeadMask',tw,th,0.5,0.5,0.035,25,2)
lm:ConnectInput('EffectMask',lmask);lm.Center={0.5,0.5}
local lw,lh=specs[5][2],specs[5][3]
local pointsW,pointsH,pointsS={},{},{}
for f=51,87,3 do
 local u=ease((f-51)/36);local w=tw+(1-tw)*u;local h=th+(1-th)*u
 table.insert(pointsW,{f,w});table.insert(pointsH,{f,h});table.insert(pointsS,{f,cover(lw,lh,w,h)})
end
anim(lmask,'Width',pointsW);anim(lmask,'Height',pointsH);anim(lm,'Size',pointsS)
anim(lmask,'CornerRadius',{{51,0.035},{87,0}})
anim(lm,'Blend',{{0,0},{50,0},{51,1}})
last=lm
-- Warm point of light follows the grid diagonally. Thin expanding ring marks the click.
local function ellipse(tag,w,h,x,y)
 local e=node('EllipseMask',tag,x,y);e.Width=w;e.Height=h;return e
end
local dot=bg('G_DotColor',1,0.75,0.32,1,21,10)
local dm=ellipse('G_DotMask',0.012,0.0213,21,9);dot:ConnectInput('EffectMask',dm)
slide(dm,{{0,0.20,0.775},{8,0.80,0.775},{17,0.80,0.50},{26,0.20,0.50},{36,0.20,0.225},{45,0.80,0.225}})
local d=merge('G_DotOn',last,dot,28,5)
anim(d,'Blend',{{0,1},{45,1},{50,0}});last=d
local ring=bg('G_RingColor',1,0.77,0.38,1,23,12)
local rm=ellipse('G_RingMask',0.02,0.036,23,11);rm.Center={0.8,0.225};rm.Solid=0;rm.BorderWidth=0.002
ring:ConnectInput('EffectMask',rm)
anim(rm,'Width',{{44,0.018},{50,0.045},{62,0.085}})
anim(rm,'Height',{{44,0.032},{50,0.080},{62,0.151}})
local burst=merge('G_Click',last,ring,30,5)
anim(burst,'Blend',{{0,0},{43,0},{44,1},{49,1},{62,0}});last=burst
outlet():ConnectInput('Input',last)
return 'Grid 105f: nine native-aspect tiles, traveling dot, click ring and center photo expansion.'
