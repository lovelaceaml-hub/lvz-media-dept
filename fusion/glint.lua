-- 60 frames, 30 fps. Transparent light pass for the existing the title title.
local last=bg("GL_Clear",0,0,0,0,0,0)
local function halo(name,w,h,alpha,x,y,soft,px,py)
 local b=bg(name.."Color",1,.74,.32,alpha,px,py)
 local e=node("EllipseMask",name.."Mask",px,py-1)
 e:SetInput("Width",w);e:SetInput("Height",h)
 e:SetInput("SoftEdge",soft)
 slide(e,x)
 b:ConnectInput("EffectMask",e)
 return b
end
-- Center travels across the title once, with a soft entrance and exit.
local sweep={{0,.365,.735},{10,.385,.745},{24,.46,.762},{36,.53,.773},{48,.605,.789},{59,.64,.80}}
local broad=halo("GL_Warm",.060,.115,.20,sweep,0,.045,1,2)
local bm=merge("GL_WarmOver",last,broad,3,4)
anim(bm,"Blend",{{0,0},{9,.55},{23,1},{38,.8},{52,.15},{59,0}})
last=bm
local core=halo("GL_Core",.012,.065,.42,sweep,0,.008,4,2)
local cm=merge("GL_CoreOver",last,core,6,4)
anim(cm,"Blend",{{0,0},{12,.35},{26,1},{36,.8},{50,.12},{59,0}})
last=cm
-- Two tiny orbit accents cross the title plane at different times.
-- Split visibility keeps the near pass bright and the far pass quiet.
for j=1,2 do
 local pts={}
 local phase=(j-1)*.7
 for f=0,59,3 do
  local u=f/59
  local a=math.pi*(.15+1.40*ease(u))+phase
  pts[#pts+1]={f,.5+.145*math.cos(a),.767+.029*math.sin(a)}
 end
 local dot=halo("GL_Orbit"..j,.006,.010,.58,pts,0,.003,7+j,2)
 local m=merge("GL_OrbitOver"..j,last,dot,9+j,4)
 anim(m,"Blend",{{0,0},{8,.35},{20,.85},{35,.35},{48,.65},{59,0}})
 last=m
end
outlet():ConnectInput("Input",last)
return "Glint: 60f, warm sweep and two orbit accents over existing the title"
