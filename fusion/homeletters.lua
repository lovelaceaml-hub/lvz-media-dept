-- 72 frames, 30 fps. Transparent individually animated lettering.
local clear=bg("HL_Clear",0,0,0,0,0,0)
local last=clear
local letters={"T","O","G","E","T","H","E","R"}
local xs={.087,.122,.157,.192,.224,.258,.293,.326}
for i,ch in ipairs(letters) do
 local tag="HL_"..i
 local x=xs[i]
 local y=.205
 local delay=(i-1)*3
 -- Sample the arc and damped return so the motion remains deterministic.
 local function path(dx,dy)
  local pts={}
  for f=0,71,2 do
   local q=math.max(0,math.min(1,(f-delay)/24))
   local bounce=0
   if f>=delay and f<delay+24 then
    bounce=.075*(1-q)^2-.018*math.sin(math.pi*q)*q
   elseif f>=delay+24 and f<delay+34 then
    local z=(f-delay-24)/10
    bounce=.012*math.sin(math.pi*z)*(1-z)
   elseif f<delay then bounce=.075 end
   local arc=.018*math.sin(math.pi*q)*(i%2==0 and 1 or -1)
   pts[#pts+1]={f,x+dx+arc,y+dy+bounce}
  end
  return pts
 end
 local function glyph(suffix,dx,dy,r,g,b,row)
  local g=words(tag..suffix,ch,.065,x+dx,y+dy,"Georgia","Bold",r,g,b,i*4,row)
  slide(g,path(dx,dy))
  return g
 end
 local shadow=glyph("_Shadow",.0025,-.006,.025,.045,.075,2)
 local edge=glyph("_Edge",.0015,-.003,.47,.24,.075,3)
 local face=glyph("_Face",0,0,1,.85,.53,4)
 local group=merge(tag.."_Depth",shadow,edge,i*4,5)
 group=merge(tag.."_FaceOver",group,face,i*4,6)
 local m=merge(tag.."_Composite",last,group,i*4,8)
 anim(m,"Blend",{{0,0},{delay+1,0},{delay+7,1},{71,1}})
 last=m
end
outlet():ConnectInput("Input",last)
return "Home letters: 72f, individual Georgia Bold arcs, warm edge and shadow"
