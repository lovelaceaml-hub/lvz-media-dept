local clear=bg("KitchenClear",0,0,0,0,0,0)
local wash=matte("KitchenWash",.021,.082,.69,.92,.126,.005,.025,.052,.84,1,1)
local wm=comp:FindTool("KitchenWashBox");wm.SoftEdge=.234
local scene=merge("KitchenUnder",clear,wash,2,3)
local ox,oy=.075,.115
local names={"Roll","Tuck","Pack","Share!"}
for i,txt in ipairs(names) do
 local x=4*i
 local ang=({48,32,16,0})[i]
 local radius=({.34,.39,.433,.48})[i]
 local col=i==4 and {1,.82,.30} or {1,.965,.855}
 local ray=matte("Spoke"..i,.5,.5,1,.0032,.05,.37,.907,.789,1,x,0)
 local line=merge("OpenRay"..i,scene,ray,x,4)
 local t=words("Action"..i,txt,.046,.5,.5,"Avenir Next","Demi Bold",col[1],col[2],col[3],x+1,0)
 local typeon=merge("FanWord"..i,line,t,x+1,4)
 local start=(i-1)*5
 local pos,cp,size,tilt,scale={}, {},{},{},{}
 for f=0,89,2 do
  local u=land((f-start)/21)
  local v=ease((f-66-(i-1)*2)/13)
  local r=math.max(.004,radius*(.05+.95*u)*(1-v))
  local a=ang*(1-.81*(1-u))*(1-v)
  local c=math.cos(math.rad(a));local s=math.sin(math.rad(a))
  local dx=c*r*9/16;local dy=s*r
  local l=math.max(.001,(r-.102)*9/16)
  table.insert(pos,{f,ox+dx,oy+dy})
  table.insert(cp,{f,ox+c*l*.5,oy+s*l*.5*16/9})
  table.insert(size,{f,l});table.insert(tilt,{f,a})
  table.insert(scale,{f,.33+.67*u-.41*v})
 end
 local rm=comp:FindTool("Spoke"..i.."Box")
 slide(rm,cp);anim(rm,"Width",size);anim(rm,"Angle",tilt)
 fade(line,start,80+(i-1)*2,5,9)
 slide(typeon,pos);anim(typeon,"Size",scale);anim(typeon,"Angle",tilt)
 fade(typeon,start+2,80+(i-1)*2,6,8)
 scene=typeon
end
local accent=bg("ApexInk",1,.74,.23,1,23,0)
local disc=node("EllipseMask","ApexPin",23,-1)
disc.Width=.024;disc.Height=.024;disc.Center={ox,oy}
accent:ConnectInput("EffectMask",disc)
local round=merge("Apex",scene,accent,24,4)
local last=merge("KitchenFade",clear,round,25,4)
fade(last,0,90,6,7)
outlet():ConnectInput("Input",last)
return "fixed point fan of four kitchen actions"
