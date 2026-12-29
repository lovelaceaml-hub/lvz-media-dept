-- Matched leftward whip, 18 frames at 30 fps. Replace the two MediaPool IDs.
-- Both sources are moving footage. The cut is at frame 9.
local function source(tag,id,x)
 local s=node("MediaIn",tag,x,-5)
 s.MediaSource="MediaPool";s.MediaID=id;s.GlobalIn=0
 s.ClipTimeStart=0;s.ClipTimeEnd=139;s.GlobalOut=139
 local t=node("TimeStretcher",tag.."Pace",x+1,-4)
 t:ConnectInput("Input",s)
 local k={}
 for f=0,17 do
  local q=tag=="GCSwipeRoadA" and (90+.60*f+.045*f*f+.009*f*f*f) or (57+.53*(f-9)+6.9*(1-math.exp(-math.max(0,f-9)/2.8)))
  table.insert(k,{f,q})
 end
 anim(t,"SourceTime",k)
 return t
end
local a=source("GCSwipeRoadA","__P08__",1)
local b=source("GCSwipeRoadB","__P07__",1)
local ta=node("Transform","GCSwipeMoveA",2,-5)
ta:ConnectInput("Input",a);ta:SetInput("Size",1.44)
slide(ta,{{0,.50,.50},{3,.492,.50},{5,.470,.50},{7,.415,.50},{8,.365,.50},{9,.31,.50},{17,.31,.50}})
local tb=node("Transform","GCSwipeMoveB",2,-7)
tb:ConnectInput("Input",b);tb:SetInput("Size",1.44)
slide(tb,{{0,.69,.50},{8,.69,.50},{9,.64,.50},{10,.585,.50},{12,.530,.50},{14,.508,.50},{17,.50,.50}})
local ba=node("Blur","GCSwipeBlurA",3,-5)
ba:ConnectInput("Input",ta)
ba:SetInput("YBlurSize",0)
anim(ba,"XBlurSize",{{0,0},{3,0},{5,2},{7,10},{8,22},{9,28},{17,28}})
local bb=node("Blur","GCSwipeBlurB",3,-7)
bb:ConnectInput("Input",tb)
bb:SetInput("YBlurSize",0)
anim(bb,"XBlurSize",{{0,28},{8,28},{9,22},{10,10},{12,2},{14,0},{17,0}})
local cut=merge("GCSwipeMatch",ba,bb,4,-5)
anim(cut,"Blend",{{0,0},{8,0},{9,1},{17,1}})
local under=bg("MatchClear",0,0,0,0,4,-1)
local whoosh=merge("FinalPan",under,cut,6,4)
whoosh.Size=2
fade(whoosh,0,18,3,4)
outlet():ConnectInput("Input",whoosh)
return "GCSwipeMatch"