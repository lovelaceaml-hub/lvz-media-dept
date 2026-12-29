-- Sample title | Opening | 105 frames, 30 fps, 1920x1080
-- Append after base.lua. __P01__ is replaced by the editor with the native skyline MediaPool ID.
local sky=node("MediaIn","TI_Skyline",0,0)
sky.MediaSource="MediaPool";sky.MediaID="__P01__"
sky.GlobalIn=0;sky.ClipTimeStart=0;sky.ClipTimeEnd=104;sky.GlobalOut=104
local backdrop=bg("OriginalSize",.008,.022,.05,1,-1,0)
local fit=merge("TI_SkylineFit",backdrop,sky,1,0);fit.Size=2
local veil=bg("TI_NavyVeil",0.025,0.055,0.105,0.44,1,-2)
local base=merge("TI_SkylineTone",fit,veil,2,0)
-- Study: oversized low-contrast title echoes anchor the frame.
local echo=words("TI_Echo","JOURNEY",0.405,0.51,0.50,"Avenir Next","Bold",0.045,0.137,0.207,2,-4)
local scene=merge("TI_EchoOnSky",base,echo,3,0)
anim(scene,"Blend",{{0,.64},{12,.95},{38,.71},{104,.67}})
slide(scene,{{0,.558,.5},{40,.5,.5},{104,.405,.5}})
-- Study: the place line and small directional rule locate the journey.
local rule=matte("TI_Rule",0.50,0.225,0.34,0.003,0,0.20,0.71,0.67,1,3,-6)
scene=merge("TI_RuleOn",scene,rule,4,0)
local place=words("TI_Place","OUR FAVORITE",0.034,0.5,0.18,"Avenir Next","Bold",0.88,0.73,0.43,4,-7)
local placeOn=merge("TI_PlaceOn",scene,place,5,0)
anim(placeOn,"Blend",{{0,0},{9,0},{17,1},{104,1}})
-- Study: layered, offset edges and a soft depth arrival.
local shadow=words("TI_FirstShadow","TODAY",0.157,0.503,0.654,"Avenir Next","Bold",0.01,0.025,0.055,5,-4)
local gold=words("TI_FirstEdge","TODAY",0.157,0.501,0.658,"Avenir Next","Bold",0.70,0.48,0.22,5,-5)
local face=words("TI_First","TODAY",0.157,0.5,0.662,"Avenir Next","Bold",0.98,0.91,0.76,5,-6)
local g1=merge("TI_FirstEdgeOn",shadow,gold,6,-5)
local g2=merge("TI_FirstFaceOn",g1,face,7,-5)
local godMove=node("Transform","TI_FirstDepth",8,-5)
godMove:ConnectInput("Input",g2)
anim(godMove,"Size",{{0,1.18},{3,1.12},{8,1.045},{14,1},{104,1}})
local godOn=merge("TI_FirstOn",placeOn,godMove,8,0)
anim(godOn,"Blend",{{0,0},{3,0},{11,1},{104,1}})
local sh=words("TI_TogetherShadow","Together",0.187,0.503,0.425,"Baskerville","Italic",0.015,0.025,0.055,8,-4)
local edge=words("TI_TogetherEdge","Together",0.187,0.501,0.428,"Baskerville","Italic",0.68,0.45,0.20,8,-5)
local call=words("TI_Together","Together",0.187,0.5,0.432,"Baskerville","Italic",0.99,0.90,0.70,8,-6)
local c1=merge("TI_CallEdgeOn",sh,edge,9,-5)
local c2=merge("TI_CallFaceOn",c1,call,10,-5)
local cm=node("Transform","TI_CallDepth",11,-5);cm:ConnectInput("Input",c2)
anim(cm,"Size",{{0,1.15},{10,1.15},{14,1.08},{20,1.02},{25,1},{104,1}})
local callOn=merge("TI_CallOn",godOn,cm,11,0)
anim(callOn,"Blend",{{0,0},{10,0},{19,1},{104,1}})
local sub=words("TI_Review","MOMENTS",0.033,0.5,0.27,"Avenir Next","Bold",0.96,0.88,0.70,11,-4)
local subOn=merge("TI_ReviewOn",callOn,sub,12,0)
anim(subOn,"Blend",{{0,0},{20,0},{28,1},{104,1}})
-- Study: one short glint passes along the rule after the title lands.
local gl=matte("TI_Glint",0.5,0.225,0.045,0.005,0,1,0.84,0.49,1,11,-6)
local gm=node("Transform","TI_GlintTravel",12,-6);gm:ConnectInput("Input",gl)
slide(gm,{{0,0.5,0.5},{29,0.33,0.5},{32,0.4,0.5},{36,0.56,0.5},{39,0.67,0.5},{104,0.67,0.5}})
local glOn=merge("TI_GlintOn",subOn,gm,13,0)
anim(glOn,"Blend",{{0,0},{28,0},{31,1},{36,1},{40,0},{104,0}})
local light=matte("TitleHighlight",.5,.50,.045,.648,0,.97,.83,.51,.27,15,-3)
local box=comp:FindTool("TitleHighlightBox")
box.Angle=-16;box.SoftEdge=.059
local ribbon=merge("TitleSweep",glOn,light,16,0)
ribbon.ApplyMode="Screen"
slide(ribbon,{{0,.06,.5},{34,.055,.5},{54,.94,.5},{104,.96,.5}})
anim(ribbon,"Blend",{{0,0},{34,0},{38,.68},{49,.67},{54,0}})
outlet():ConnectInput("Input",ribbon)
return "TI 105f title composition connected"
