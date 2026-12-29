-- R33. Append after base.lua. 1920x1080, 30fps, frames 0–89.
local specs={{'__PIC1__',__W1__,__H1__},{'__PIC2__',__W2__,__H2__},{'__PIC3__',__W3__,__H3__},{'__PIC4__',__W4__,__H4__},{'__PIC5__',__W5__,__H5__}}
local scene=bg('WV_Night',.025,.043,.085,1,0,8)
local top=matte('WV_TealRail',.5,.83,.84,.002,0,.10,.53,.52,.65,-11,11)
scene=merge('WV_TealOn',scene,top,-9,8)
local dot=matte('WV_CoralMark',.08,.83,.006,.011,0,1,.37,.28,1,-10,11)
scene=merge('WV_CoralOn',scene,dot,-8,8)
local clear=bg('WV_Clear',0,0,0,0,-12,12)
local tw,th=.255,.43
local function tile(i)
 local tag='WV'..i
 local rim=matte(tag..'Rim',.5,.5,tw+.005,th+.009,.04,.83,.63,.32,1,-10,10-i*3)
 local frame=merge(tag..'Frame',clear,rim,-8,10-i*3)
 local src=photo(tag..'Source',specs[i][1],-12)
 local fit=node('Transform',tag..'Fit',-10,8-i*3)
 fit:ConnectInput('Input',src)
 fit.Size=math.max(tw*1920/specs[i][2],th*1080/specs[i][3])
 local mask=rect(tag..'Crop',tw,th,.5,.5,.04,-8,6-i*3)
 local pic=merge(tag..'Pic',frame,fit,-6,8-i*3)
 pic:ConnectInput('EffectMask',mask)
 local sh=matte(tag..'Shade',.5,.5,tw+.012,th+.018,.045,.005,.012,.024,.72,-8,4-i*3)
 local sm=node('Transform',tag..'ShadeMove',i*3,2)
 sm:ConnectInput('Input',sh)
 local mv=node('Transform',tag..'Move',i*3,4)
 mv:ConnectInput('Input',pic)
 return mv,sm
end
local motion={}
for i=1,5 do
 local mv,sm=tile(i)
 local pos,shadow,sz,vis={},{},{},{}
 for f=0,89,3 do
  local entry=ease((f-(i-1)*4)/12)
  local travel=ease(f/60)
  local settle=ease((f-57)/18)
  local x=.5+(i-3)*.186 + .10*math.sin(math.pi*2*travel)
  local y=.5+.115*math.sin((i-3)*1.12-2*math.pi*travel)
  local size=.78+.11*math.cos((i-3)*1.12-2*math.pi*travel)
  local endx=({.105,.285,.5,.715,.895})[i]
  local endy=({.52,.50,.50,.50,.52})[i]
  local endsize=({.66,.72,1.30,.72,.66})[i]
  x=x*(1-settle)+endx*settle
  y=y*(1-settle)+endy*settle
  size=size*(1-settle)+endsize*settle
  pos[#pos+1]={f,x,y};shadow[#shadow+1]={f,x+.004*size,y-.015*size}
  sz[#sz+1]={f,size};vis[#vis+1]={f,entry}
 end
 slide(mv,pos);slide(sm,shadow)
 anim(mv,'Size',sz);anim(sm,'Size',sz)
 motion[i]={mv,sm,vis}
end
-- The central portrait is rendered last so its final enlarged frame stays clear.
for _,i in ipairs({1,5,2,4,3}) do
 local p=motion[i]
 local s=merge('WV_ShadowOn'..i,scene,p[2],20,8-i*2)
 anim(s,'Blend',p[3])
 local m=merge('WV_PortraitOn'..i,s,p[1],22,8-i*2)
 anim(m,'Blend',p[3]);scene=m
end
outlet():ConnectInput('Input',scene)
return 'R33 wave 90f: five framed portraits travel a staggered sinusoidal path, then settle around the central hero at f75.'
