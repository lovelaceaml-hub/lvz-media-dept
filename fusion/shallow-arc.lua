local inputs={"__PIC1__","__PIC2__","__PIC3__","__PIC4__","__PIC5__"}
-- Study. Flat photographic arc, with an independent forward movement.
local pi=math.pi
local widths={__W1__,__W2__,__W3__,__W4__,__W5__}
local heights={__H1__,__H2__,__H3__,__H4__,__H5__}
local function arcslide(n,pts)
 n.Center=XYPath()
 local p=n.Center:GetConnectedOutput():GetTool()
 p.X=BezierSpline();p.Y=BezierSpline()
 for _,k in ipairs(pts) do p.X[k[1]+t0]=k[2];p.Y[k[1]+t0]=k[3] end
end
local function turn(f)
 local a=0
 for _,s in ipairs({12,39,66}) do a=a+ease((f-s)/10) end
 return a
end
local scene=bg("ArcNight",.024,.092,.105,1,-12,8)
local papers={}
for i=1,5 do
 local tag="Arc"..i
 local y=8-i*4
 local paper=bg(tag.."Ivory",.96,.91,.79,1,-8,y)
 local inset=matte(tag.."Inset",.5,.5,.974,.963,.045,.08,.16,.17,1,-7,y-1)
 local src=photo(tag.."Source",inputs[i],-10)
 local fit=node("Transform",tag.."Fit",-8,y-2)
 fit:ConnectInput("Input",src);fit:SetInput("Size",.94*math.min(1920/widths[i],1080/heights[i]))
 local inside=merge(tag.."Photo",inset,fit,-6,y-2)
 local card=merge(tag.."Frame",paper,inside,-4,y)
 local mask=rect(tag.."Round",.999,.999,.5,.5,.045,-5,y-3)
 local cut=node("Transform",tag.."Cut",-2,y)
 cut:ConnectInput("Input",card);cut:ConnectInput("EffectMask",mask)
 local shadow=matte(tag.."Shadow",.5,.5,1,1,.045,.008,.022,.025,.60,-3,y-2)
 local st=node("Transform",tag.."ShadowMove",0,y-2)
 st:ConnectInput("Input",shadow)
 local mv=node("Transform",tag.."Move",0,y)
 mv:ConnectInput("Input",cut)
 local centers,shcent,sz,ang,vis={},{},{},{},{}
 for f=0,104,2 do
  local theta=(i-3)*.48-turn(f)*.48
  theta=(theta+1.2)%2.4-1.2
  local emphasis=math.exp(-((theta/.42)^2))
  local cx=.5+1.065*math.sin(theta)/(16/9)
  local cy=.21+.32*math.cos(theta)+.013*emphasis
  local size=.203+.231*emphasis
  local angle=-theta*180/pi*.28
  local alpha=math.min(1,math.max(0,(1.2-math.abs(theta))/.15))
  centers[#centers+1]={f,cx,cy}
  shcent[#shcent+1]={f,cx+.002,cy-.012}
  sz[#sz+1]={f,size};ang[#ang+1]={f,angle};vis[#vis+1]={f,alpha}
 end
 arcslide(mv,centers);arcslide(st,shcent)
 anim(mv,"Size",sz);anim(st,"Size",sz)
 anim(mv,"Angle",ang);anim(st,"Angle",ang)
 papers[i]={mv,st,vis}
end
-- Smaller outer pictures are composited first, then the active picture.
-- Each card has its own moving shadow.
for i=1,5 do
 local p=papers[i]
 local sh=merge("ArcShadowMerge"..i,scene,p[2],3,8-i*4)
 anim(sh,"Blend",p[3])
 local m=merge("ArcOver"..i,sh,p[1],5,8-i*4)
 anim(m,"Blend",p[3])
 scene=m
end
local kicker=words("ArcKicker","OUR FAVORITE",.037,.5,.89,"Baskerville","Italic",.96,.72,.35,7,8)
scene=merge("ArcKickerOver",scene,kicker,9,8)
local title=words("ArcTitle","Together",.062,.5,.807,"Avenir Next","Bold",.97,.92,.82,7,6)
scene=merge("ArcTitleOver",scene,title,11,8)
local line=words("Early","One big day.",.039,.5,.152,"Baskerville","Italic",1,.933,.786,10,11)
local join=merge("Caption",scene,line,13,8)
fade(join,0,105,4,6)
outlet():ConnectInput("Input",join)
return "Five portraits on an eased arc, with forward scale and moving shadows."
