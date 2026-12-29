-- Incoming-call glass, f0-134. Source __P03__ remains the underlying edit.
local clear=bg("DemoGlassClear",0,0,0,0,1,0)
local src=node("MediaIn","DemoGlassSource",1,-5)
src.MediaSource="MediaPool";src.MediaID="__P03__";src.GlobalIn=0
src.ClipTimeStart=0;src.ClipTimeEnd=134;src.GlobalOut=134
local blur=node("Blur","DemoGlassBlur",2,-5)
blur:ConnectInput("Input",src)
blur:SetInput("XBlurSize",5);blur:SetInput("YBlurSize",5)
local lensmask=rect("DemoGlassLensMask",.32,.15,.795,.48,.20,2,-6)
local shade=matte("DemoGlassShadow",.795,.475,.33,.16,.20,.01,.025,.07,.42,1,-7)
local soft=node("Blur","DemoGlassShadowSoft",2,-7)
soft:ConnectInput("Input",shade)
soft:SetInput("XBlurSize",3);soft:SetInput("YBlurSize",3)
local base=merge("DemoGlassShadowOver",clear,soft,2,-5)
local lens=merge("DemoGlassLens",base,blur,3,-5)
lens.Size=2
lens:ConnectInput("EffectMask",lensmask)
local rim=matte("DemoGlassRim",.795,.48,.324,.156,.20,.82,.92,1,.72,3,-3)
local rimbox=comp:FindTool("DemoGlassRimBox")
rimbox:SetInput("Solid",0);rimbox:SetInput("BorderWidth",.0025)
local panel=matte("DemoGlassTint",.795,.48,.318,.146,.19,.035,.075,.15,.74,4,-3)
local v=merge("DemoGlassEdgeOver",lens,rim,5,-4)
v=merge("DemoGlassTintOver",v,panel,6,-4)
local title=words("DemoGlassTitle","Slide to answer",.026,.827,.481,"Avenir Next","Bold",.94,.97,1,5,-1)
local light=bg("GCAnswerHalo",.22,.85,.68,1,6,-6)
local bl=node("EllipseMask","GCAnswerDot",7,-6)
bl.Width=.046;bl.Height=.046;bl.Center={.681,.481}
light:ConnectInput("EffectMask",bl)
local halo=merge("GCAnswerButton",v,light,7,-5)
local arrow=words("GCAnswerChevron","›",.045,.681,.481,"Avenir Next","Bold",.01,.107,.19,7,-7)
v=merge("GCAnswerDetail",halo,arrow,8,-5)
local typeOn=merge("DemoGlassTitleOver",v,title,7,-3)
anim(typeOn,"Blend",{{0,0},{16,0},{24,1},{115,1},{124,0}})
v=typeOn
local masks={"DemoGlassRimBox","DemoGlassTintBox","DemoGlassShadowBox","DemoGlassLensMask"}
local widest={.324,.318,.33,.32}
for j,id in ipairs(masks) do
 local mask=assert(comp:FindTool(id))
 anim(mask,"Width",{{0,.072},{8,.072},{13,.157},{24,widest[j]},{109,widest[j]},{122,.32},{131,.089}})
 anim(mask,"CornerRadius",{{0,.52},{27,.32},{113,.32},{133,.50}})
end
anim(halo,"Blend",{{0,0},{12,0},{16,1},{123,1},{127,0}})
-- A narrow, soft-opacity highlight crosses the upper glass edge.
local glint=matte("DemoGlassGlint",.70,.553,.042,.003,.48,1,.82,.46,.85,6,-1)
local gm=merge("DemoGlassGlintOver",v,glint,9,-3)
slide(comp:FindTool("DemoGlassGlintBox"),{{0,.65,.553},{30,.65,.553},{64,.93,.553},{100,.93,.553}})
anim(gm,"Blend",{{0,0},{28,0},{32,.85},{60,.85},{65,0},{134,0}})
local move=node("Transform","DemoGlassFloat",10,-3)
move:ConnectInput("Input",gm)
move.Pivot={.795,.48}
slide(move,{{0,.22,.417},{7,.22,.417},{14,.36,.468},{22,.519,.525},{30,.5,.519},{102,.5,.519},{115,.49,.516},{122,.5,.519},{134,.25,.35}})
anim(move,"Size",{{0,.07},{8,.07},{14,.52},{22,1.048},{29,1},{119,1},{126,1.08},{134,.3}})
anim(move,"Angle",{{0,-9},{8,-9},{17,3},{24,0},{118,0},{128,2},{134,2}})
local overlay=merge("DemoGlassVisible",clear,move,11,-3)
anim(overlay,"Blend",{{0,0},{7,0},{13,1},{120,1},{127,.82},{133,0},{134,0}})
local ringcolor=bg("DemoGlassTapColor",1,.72,.28,1,9,-7)
local ring=node("EllipseMask","DemoGlassTapMask",9,-8)
ring:SetInput("Solid",0);ring:SetInput("BorderWidth",.004)
ring.Center={.50,.286}
anim(ring,"Width",{{0,.022},{126,.022},{130,.066},{134,.105}})
anim(ring,"Height",{{0,.022},{126,.022},{130,.066},{134,.105}})
ringcolor:ConnectInput("EffectMask",ring)
local last=merge("DemoGlassTapOver",overlay,ringcolor,12,-3)
anim(last,"Blend",{{0,0},{125,0},{127,.85},{130,.55},{134,0}})
-- Slide the control toward the connected state and clear its label.
local button=assert(comp:FindTool("GCAnswerButton"))
local detail=assert(comp:FindTool("GCAnswerDetail"))
local textlayer=assert(comp:FindTool("DemoGlassTitleOver"))
local swipe={{0,.5,.50},{93,.5,.50},{98,.496,.5},{100,.497,.5},{103,.505,.5},{106,.535,.5},{109,.6,.5},{112,.676,.5},{115,.719,.5},{117,.731,.5},{119,.728,.5},{134,.728,.5}}
slide(button,swipe)
slide(detail,swipe)
anim(textlayer,"Blend",{{0,0},{16,0},{24,1},{96,1},{100,.63},{105,0},{134,0}})
anim(detail,"Blend",{{0,0},{12,0},{16,1},{121,1},{126,0},{134,0}})
anim(button,"Blend",{{0,0},{12,0},{16,1},{121,1},{126,0},{134,0}})
outlet():ConnectInput("Input",last)
return "DemoGlassVisible"
