local attrs=comp:GetAttrs()
local t0=tonumber(attrs.COMPN_RenderStart) or tonumber(attrs.COMPN_GlobalStart) or 0
local function node(id,name,x,y)
 local n=comp:FindTool(name)
 if not n then n=assert(comp:AddTool(id,x,y),name);n:SetAttrs({TOOLS_Name=name}) end
 return n
end
local function bg(name,r,g,b,a,x,y)
 local t=node("Background",name,x,y)
 t:SetInput("UseFrameFormatSettings",0);t:SetInput("Width",1920);t:SetInput("Height",1080)
 t:SetInput("TopLeftRed",r);t:SetInput("TopLeftGreen",g);t:SetInput("TopLeftBlue",b);t:SetInput("TopLeftAlpha",a)
 return t
end
local function merge(name,under,over,x,y)
 local v=node("Merge",name,x,y)
 v:ConnectInput("Background",under);v:ConnectInput("Foreground",over)
 return v
end
local function rect(name,w,h,cx,cy,rad,x,y)
 local t=node("RectangleMask",name,x,y)
 t:SetInput("Width",w);t:SetInput("Height",h);t.Center={cx,cy}
 t:SetInput("CornerRadius",rad or 0)
 return t
end
local function ease(u)
 u=math.max(0,math.min(1,u))
 return u*u*(3-2*u)
end
local function land(u)
 u=math.max(0,math.min(1,u));return 1-(1-u)^3
end
local function anim(n,param,points)
 n[param]=BezierSpline()
 if points[1][1]>0 then n[param][t0]=points[1][2] end
 for _,k in ipairs(points) do n[param][k[1]+t0]=k[2] end
end
local function slide(n,points)
 n.Center=XYPath()
 local p=n.Center:GetConnectedOutput():GetTool()
 p.X=BezierSpline();p.Y=BezierSpline()
 for _,k in ipairs(points) do p.X[k[1]+t0]=k[2];p.Y[k[1]+t0]=k[3] end
end
local function outlet()
 return comp:FindTool("MediaOut1") or node("MediaOut","MediaOut1",15,4)
end
local function timed(n,a,b)
 if a==0 then anim(n,'Blend',{{0,1},{b-1,1},{b,0}})
 else anim(n,'Blend',{{0,0},{a-1,0},{a,1},{b-1,1},{b,0}}) end
end
local function photo(id,asset,where)
 local s=node("MediaIn",id,where,-4)
 s.MediaSource="MediaPool";s.MediaID=asset;s.GlobalIn=0
 s.ClipTimeStart=0;s.ClipTimeEnd=0
 s.HoldLastFrame=attrs.COMPN_RenderEnd;s.GlobalOut=attrs.COMPN_RenderEnd
 return s
end
local function words(tag,label,sz,cx,cy,font,style,r,g,b,x,y)
 local t=node("TextPlus",tag,x,y)
 t.StyledText=label;t.Size=sz;t.Center={cx,cy}
 t.Font=font;t.Style=style
 t.Red1=r;t.Green1=g;t.Blue1=b
 return t
end
local function matte(tag,cx,cy,w,h,round,r,g,b,alpha,x,y)
 local solid=bg(tag.."Color",r,g,b,alpha,x,y)
 local mask=rect(tag.."Box",w,h,cx,cy,round,x,y-1)
 solid:ConnectInput("EffectMask",mask)
 return solid
end
local function fade(n,a,b,fi,fo)
 anim(n,"Blend",{{a,0},{a+fi,1},{b-1-fo,1},{b-1,0}})
end
