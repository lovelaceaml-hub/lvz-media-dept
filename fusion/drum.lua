local inputs={"__PIC1__","__PIC2__","__PIC3__","__PIC4__","__PIC5__"}
-- Study. Perspective projection of five radial photo planes.
local pi=math.pi
local widths={__W1__,__W2__,__W3__,__W4__,__W5__}
local heights={__H1__,__H2__,__H3__,__H4__,__H5__}
local function panel(tag,i,y,x)
 local paper=bg(tag.."Ivory",.96,.91,.79,1,x,y)
 local inside=matte(tag.."Inset",.5,.5,.974,.963,.045,.08,.16,.17,1,x+1,y-1)
 local s=photo(tag.."Source", inputs[i],x-2)
 local fit=node("Transform",tag.."Fit",x-1,y-2)
 fit:ConnectInput("Input",s)
 -- Fit the whole image inside the landscape frame. MediaIn uses fit.
 fit:SetInput("Size",.94*math.min(1920/widths[i],1080/heights[i]))
 local inner=merge(tag.."Photo",inside,fit,x+2,y-2)
 local frame=merge(tag.."Frame",paper,inner,x+3,y)
 local mask=rect(tag.."Round",.999,.999,.5,.5,.045,x+3,y-2)
 local cut=node("Transform",tag.."Cut",x+4,y)
 cut:ConnectInput("Input",frame);cut:ConnectInput("EffectMask",mask)
 return cut
end
local function pinpoints(n,key,pts)
 n[key]=XYPath()
 local p=n[key]:GetConnectedOutput():GetTool()
 p.X=BezierSpline();p.Y=BezierSpline()
 for _,k in ipairs(pts) do p.X[k[1]+t0]=k[2];p.Y[k[1]+t0]=k[3] end
end
local function phase(f)
 local v=0
 for k=0,3 do v=v+ease((f-(12+24*k))/12) end
 return v*2*pi/5
end
local scene=bg("DrumNight",.024,.092,.105,1,-12,8)
local w=1.30
local h=w*9/16
local radius=w/(2*math.tan(pi/5))
local d=4.7
local focal=2.79
local ratio=16/9
local corners={{"TopLeft",-1,1},{"TopRight",1,1},{"BottomLeft",-1,-1},{"BottomRight",1,-1}}
for i=1,5 do
 local tag="Drum"..i
 local y=8-i*4
 local card=panel(tag,i,y,-8)
 local pin=node("CornerPositioner",tag.."Perspective",-2,y)
 pin:ConnectInput("Input",card)
 local shade=bg(tag.."ShadowInk",.008,.022,.025,.60,-7,y-2)
 local shadowmask=rect(tag.."ShadowRound",.999,.999,.5,.5,.045,-8,y-3)
 shade:ConnectInput("EffectMask",shadowmask)
 local sp=node("CornerPositioner",tag.."ShadowPerspective",-2,y-2)
 sp:ConnectInput("Input",shade)
 local pts={{},{},{},{}}
 local spts={{},{},{},{}}
 local opacity={}
 for f=0,119,3 do
  local theta=2*pi*(i-1)/5-phase(f)
  theta=(theta+pi)%(2*pi)-pi
  local lim=math.acos(radius/d)
  local visible=math.abs(theta)<lim
  local a=math.max(-lim+.008,math.min(lim-.008,theta))
  local c,s=math.cos(a),math.sin(a)
  local alpha=visible and math.min(1,math.max(0,(lim-math.abs(theta))/.10)) or 0
  opacity[#opacity+1]={f,alpha}
  for k,q in ipairs(corners) do
   local u=q[2]*w/2
   local v=q[3]*h/2
   local X=radius*s+u*c
   local Z=radius*c-u*s
   local scale=focal/(d-Z)
   local px=.5+scale*X/ratio
   local py=.446+scale*v
   pts[k][#pts[k]+1]={f,px,py}
   spts[k][#spts[k]+1]={f,px+.0015,py-.012}
  end
 end
 for k,q in ipairs(corners) do
  pinpoints(pin,q[1],pts[k]);pinpoints(sp,q[1],spts[k])
 end
 local sm=merge(tag.."ShadowMerge",scene,sp,1,y)
 anim(sm,"Blend",opacity)
 local m=merge(tag.."Over",sm,pin,3,y)
 anim(m,"Blend",opacity)
 scene=m
end
local label=words("DrumKicker","JUNE",.024,.5,.923,"Avenir Next","Bold",.96,.72,.35,5,8)
scene=merge("DrumLabel",scene,label,7,8)
local title=words("DrumTitle","Summer memories",.063,.5,.826,"Baskerville","Italic",.97,.92,.82,5,6)
scene=merge("DrumTitleOver",scene,title,9,8)
outlet():ConnectInput("Input",scene)
return "Five projected photo planes, fixed Together title, four eased turns."
