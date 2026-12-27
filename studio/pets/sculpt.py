"""Original Buddy sculptures, second edition. Run at project root:
blender -b -t 6 --python-exit-code 1 -P studio/pets/sculpt.py [-- milo british ...]
PET_PROOF=1 writes small test renders to studio/pets/proofs only.
"""
import bpy as B, sys, os, math
from math import sin,cos,pi
from mathutils import Vector
proof=os.environ.get('PET_PROOF')=='1'
proofs=os.path.abspath('studio/pets/proofs')
os.makedirs(proofs,exist_ok=True)
root=proofs if proof else os.path.abspath('public/relay/buddy-room/models')
scene=B.context.scene
# coat, shadow fur, warm mask, iris, tuft highlights
palette={
 'milo':('FF9E28','A43A15','FFF0CD','E57817','FFCC53'),
 'british':('5E88C1','1F3263','FFF9F2','00C6A2','9FC6FF'),
 'lop':('FFBB9E','CA635D','FFF8E8','AE4396','FFD8BB'),
 'hamster':('F08A2B','963926','FFF1BF','A23621','FFBC38'),
 'cockatiel':('FFCE16','1C4395','FFF6AB','058FB7','FFF469')}
def material(name,value):
 m=B.data.materials.new(name);m.use_nodes=True
 shader=m.node_tree.nodes.get('Principled BSDF')
 c=[(int(value[i:i+2],16)/255)**2.2 for i in (0,2,4)]+[1]
 shader.inputs['Base Color'].default_value=c
 shader.inputs['Roughness'].default_value=.255 if name in ['eye','iris','nose','rose'] else .55
 if name=='sparkle':
  shader.inputs['Emission Color'].default_value=c
  shader.inputs['Emission Strength'].default_value=.7
 mat[name]=m
def put(o,n,p,xyz,c=None):
 scene.collection.objects.link(o);o.name=n;o.parent=p;o.location=xyz
 if c:o.data.materials.append(mat[c])
 return o
def group(n,p,xyz):return put(B.data.objects.new(n,None),n,p,xyz)
def surface(n,p,c,vs,fs,xyz=(0,0,0)):
 me=B.data.meshes.new(n);me.from_pydata(vs,[],fs);me.update()
 for face in me.polygons:face.use_smooth=True
 return put(B.data.objects.new(n,me),n,p,xyz,c)
# Interpolating cubic splines. Profiles are sketched from bottom to top.
def spline(keys,steps=2,loop=False):
 def get(i):return keys[i%len(keys)] if loop else keys[max(0,min(i,len(keys)-1))]
 rows=[]
 for i in range(len(keys)-(0 if loop else 1)):
  for j in range(steps):
   t=j/steps
   rows.append(tuple(b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*b-3*c+d-a))) for a,b,c,d in zip(get(i-1),get(i),get(i+1),get(i+2))))
 if not loop:rows.append(keys[-1])
 return rows
def strip(fs,i,j,m):
 fs.extend((i+a,i+(a+1)%m,j+(a+1)%m,j+a) for a in range(m))
def signed(x,q):return math.copysign(abs(x)**q,x)
def loft(n,p,c,rows,m=20,q=1,xyz=(0,0,0)):
 vs=[];fs=[]
 for j,row in enumerate(rows):
  z,w,d,cy,cx=(*row,0,0)[:5]
  for a in range(m):
   t=a*2*pi/m
   vs.append((cx+w*signed(cos(t),q),cy+d*signed(sin(t),q),z))
  if j:strip(fs,(j-1)*m,j*m,m)
 fs.extend([tuple(reversed(range(m))),tuple(range(len(vs)-m,len(vs)))])
 return surface(n,p,c,vs,fs,xyz)
# Curved forms with a swept axis and independently tapered ends.
def drop(n,p,c,pos,r,angle=0,tilt=0,taper=0,bend=0,lean=0,q=1,m=12,steps=8,yaw=0):
 rows=[]
 for j in range(steps+1):
  a=pi*(j/steps-.5)*.98
  z=signed(sin(a),q);scale=cos(a)**q*(1-z*taper)
  rows.append((r[2]*z,r[0]*scale,r[1]*scale,lean*z*z,bend*z*z))
 o=loft(n,p,c,rows,m,q,pos);o.rotation_euler=(tilt,angle,yaw)
 return o
def line(n,p,c,points,r,widths=None,sides=7):
 # Tapered curved tube along the stroke. Rotation-minimizing cross sections.
 rows=spline([(*pt,r*(widths[i] if widths else .36 if i in (0,len(points)-1) else 1)) for i,pt in enumerate(points)],4)
 vs=[];fs=[];v=Vector((0,1,0))
 for j,row in enumerate(rows):
  t=(Vector(rows[min(len(rows)-1,j+1)][:3])-Vector(rows[max(j-1,0)][:3])).normalized()
  if abs(v.dot(t))>.99:v=Vector((1,0,0))
  u=v.cross(t).normalized();v=t.cross(u)
  for i in range(sides):
   a=i*2*pi/sides
   vs.append(Vector(row[:3])+row[3]*(u*cos(a)+v*sin(a)))
  if j:strip(fs,(j-1)*sides,j*sides,sides)
 fs.extend([tuple(reversed(range(sides))),tuple(range(len(vs)-sides,len(vs)))])
 return surface(n,p,c,vs,fs)
# Painted markings hug the same loft as the face; no detached markings on side views.
def depth(rows,x,z,q):
 for a,b in zip(rows,rows[1:]):
  if a[0]<=z<=b[0]:
   f=(z-a[0])/(b[0]-a[0]);w,d,y=[u+(v-u)*f for u,v in zip(a[1:],b[1:])]
   return y-d*max(0,1-abs(x/w)**(2/q))**(q/2)
 raise ValueError((x,z))
def patch(n,p,c,path,front,h=.014,steps=3,loops=4):
 outline=spline(path,steps,True)
 if sum(a*d-b*x for (a,b),(x,d) in zip(outline,outline[1:]+outline[:1]))<0:outline.reverse()
 m=len(outline)
 x0,z0=(sum(s)/m for s in zip(*outline))
 vs=[(x0,front(x0,z0)-h,z0)];fs=[]
 for j in range(loops):
  s=(j+1)/loops
  for x,z in outline:
   x,z=x0+s*(x-x0),z0+s*(z-z0)
   vs.append((x,front(x,z)-h,z))
  if j:strip(fs,1+j*m,1+(j-1)*m,m)
  else:fs.extend((0,i+1,(i+1)%m+1) for i in range(m))
 return surface(n,p,c,vs,fs)
def oval(n,p,c,x,z,rx,rz,front,h=.018,tilt=0):
 return patch(n,p,c,[(x+rx*cos(t*pi/4),z+rz*sin(t*pi/4)+tilt*cos(t*pi/4)) for t in range(8)],front,h,2,2)
# A sculpted cup with a raised rim, a warm inner bowl and a convex back.
def earCup(p,outer,path,s,back=.115,inside='blush'):
 outline=spline([(x*s,z) for x,z in path],4,True)
 if sum(a*d-b*x for (a,b),(x,d) in zip(outline,outline[1:]+outline[:1]))<0:outline.reverse()
 m=len(outline);x0,z0=(sum(a)/m for a in zip(*outline))
 vs=[];fs=[]
 for j,(r,y) in enumerate([(.02,1.6),(.58,1.32),(.92,.74),(1,.02),(.95,-.55),(.83,-.94),(.7,-.88),(.62,-.53),(.47,-.28),(.19,-.19),(.01,-.19)]):
  for x,z in outline:
   vs.append((x0+r*(x-x0),back*y,z0+r*(z-z0)))
  if j:strip(fs,(j-1)*m,j*m,m)
 obj=surface('Shell',p,outer,vs,fs)
 obj.data.materials.append(mat[inside]);obj.data.materials.append(mat['rose'])
 for f in obj.data.polygons:
  if f.index>=6*m:f.material_index=2 if f.index<7*m else 1

# Different head cross-sections: puppy brow, flared cat ruff, round rabbit,
# full sunflower cheeks and a jaunty sloping crest.
heads={
 'milo':[(-.70,.04,.05,.01),(-.64,.42,.4,.01),(-.48,.74,.64,0),(-.23,.9,.76,-.035),(.07,.921,.76,-.012),(.37,.835,.68,.045),(.60,.58,.48,.08),(.742,.29,.24,.08),(.769,.03,.03,.08)],
 'british':[(-.68,.035,.03,0),(-.625,.47,.39,0),(-.48,.827,.67,-.036),(-.20,.995,.778,-.055),(.035,.965,.782,-.023),(.36,.79,.643,.035),(.56,.62,.475,.075),(.697,.33,.27,.077),(.727,.04,.03,.077)],
 'lop':[(-.705,.04,.035,0),(-.64,.4,.35,-.04),(-.50,.68,.585,-.078),(-.30,.82,.714,-.074),(-.09,.83,.73,-.042),(.21,.739,.677,-.004),(.49,.61,.582,.02),(.697,.38,.366,.04),(.783,.035,.035,.045)],
 'hamster':[(-.64,.03,.03,0),(-.605,.46,.37,0),(-.46,.837,.627,-.03),(-.235,1.035,.797,-.052),(-.024,.954,.774,-.03),(.25,.812,.713,-.01),(.545,.586,.456,.046),(.682,.31,.255,.02),(.72,.03,.028,.02)],
 'cockatiel':[(-.65,.045,.035,0),(-.568,.368,.364,-.055),(-.394,.641,.61,-.056),(-.102,.786,.676,-.025),(.15,.742,.65,.013),(.37,.615,.531,.042),(.568,.34,.307,.096),(.641,.038,.035,.09)]
}
def make(k):
 global mat
 B.ops.object.select_all(action='SELECT');B.ops.object.delete(use_global=False)
 for m in list(B.data.meshes):
  if not m.users:B.data.meshes.remove(m)
 for x in list(B.data.materials):B.data.materials.remove(x)
 mat={}
 colors=dict(zip(['coat','shade','cream','iris','honey'],palette[k]))
 colors.update(eye='23172C',nose='532033',sparkle='FFFDF4',rose='F3506B',blush='FF9996',nectar='FF751A',lagoon='12B8B6',milk='FFFCF1',sun='FFD854',shell='FFC194',surf='71ECE0',ink='451926',apricot='FF7760')
 for n,c in colors.items():material(n,c)
 dog=k=='milo';cat=k=='british';hare=k=='lop';mouse=k=='hamster';bird=k=='cockatiel'
 top,ex,ez,r,body,by={
 'milo':(1.595,.396,-.025,.166,.57,.69),
 'british':(1.513,.408,-.021,.177,.59,.65),
 'lop':(1.53,.352,-.089,.155,.529,.66),
 'hamster':(1.218,.427,.09,.146,.69,.49),
 'cockatiel':(1.49,.335,-.012,.165,.535,.693)}[k]
 base=group('Pet',None,(0,0,0))
 torso=group('Torso',base,(0,0,0))
 head=group('Head',base,(0,-.062,top))
 cap=spline(heads[k],3);q=.965 if hare or bird else .9
 front=lambda x,z:depth(cap,x,z,q)
 loft('Face',head,'coat',cap,36,q)
 if mouse or cat or dog:
  shape=([(.0,.081),(.123,.031),(.282,-.151),(.46,-.19),(.695,-.10),(.881,-.103),(.912,-.222),(.791,-.363),(.50,-.48),(.26,-.535),(.0,-.551)] if mouse else
         [(0,.174),(.117,.11),(.237,-.138),(.492,-.235),(.681,-.218),(.714,-.309),(.504,-.473),(.281,-.555),(0,-.58)] if cat else
         [(0,.292),(.071,.194),(.141,.054),(.175,-.06),(.257,-.15),(.43,-.235),(.59,-.231),(.624,-.334),(.429,-.475),(.266,-.529),(0,-.557)])
  patch('Mask',head,'cream',shape+[(-x,z) for x,z in shape[-2:0:-1]],front,.017,3,10)
 if dog:
  patch('Toffee spot',head,'shade',[(.192,.084),(.232,.273),(.448,.386),(.629,.307),(.693,.094),(.618,-.101),(.454,-.201),(.272,-.161)],front,.014,3,6)
 if hare:
  patch('Mochi',head,'cream',[(0,.037),(.113,-.083),(.181,-.227),(.36,-.297),(.476,-.303),(.475,-.439),(.252,-.542),(0,-.565),(-.252,-.542),(-.475,-.439),(-.476,-.303),(-.36,-.297),(-.181,-.227),(-.113,-.083)],front,.016,3,7)
 if bird:
  patch('Buttercup',head,'cream',[(0,.036),(.155,.17),(.39,.23),(.6,.089),(.652,-.185),(.507,-.367),(0,-.51),(-.507,-.367),(-.652,-.185),(-.6,.089),(-.39,.23),(-.155,.17)],front,.024,4,10)
 # Glass inset eyes with a dark limbal ring, lower iris and painted reflection.
 for s in [-1,1]:
  suffix='L' if s<0 else 'R'
  eg=group('Eye'+suffix,head,(s*ex,front(ex,ez)-.012,ez))
  # Keep the glass lens almost flush with the sculpt. Eye group transforms
  # still let the viewer blink or squint without detaching the catchlights.
  eg.rotation_euler.z=s*(.374 if bird or mouse else .306)
  eg.rotation_euler.y=s*(.102 if cat else -.054 if dog else .015)
  glass=group('Lens',eg,(0,0,0))
  glass.scale=(1.04 if cat else 1,.727,.945 if cat else 1)
  eg=glass
  drop('Rim',eg,'eye',(0,0,0),(r,.085,r*1.105),q=.94,m=20,steps=10)
  drop('Iris',eg,'iris',(0,-.044,-r*.111),(r*.9,.067,r*.9),m=18)
  drop('Pupil',eg,'eye',(0,-.072,r*.139),(r*.802,.052,r*.773),m=18)
  drop('Glint',eg,'sparkle',(-r*.312,-.119,r*.47),(r*.25,.017,r*.256))
  drop('Glint',eg,'sparkle',(r*.416,-.106,-r*.231),(r*.13,.013,r*.13))
  drop('Glint',eg,'sparkle',(-r*.23,-.094,-r*.664),(r*.165,.008,r*.07),angle=-.25)
  # Dark arcuate upper lid and glazed lower rim.
  line('Lid',eg,'eye',[(s*r*-.88,-.031,r*.416),(0,-.026,r*1.054),(s*r*.712,-.023,r*.803),(s*r*.977,-.015,r*.288)],.022,[.15,.67,.96,.14])
  if cat or hare:
   line('Lash',eg,'eye',[(s*.104,-.029,.077),(s*.163,-.018,.095),(s*.196,-.021,.133)],.025,[.88,.76,.09])
  if not bird:
   oval('Brow',head,'cream' if dog or mouse else 'shade',s*(ex-.012),ez+.267,.09 if dog else .068,.046 if dog else .022,front,.029,-s*.006)
  bx,bz=(.59,-.162) if bird else (.594,-.221) if hare else (.671,-.162) if mouse else (.654,-.204)
  if not mouse:oval('Cheek',head,'nectar' if bird else 'blush',s*bx,bz,.137 if bird else .112,.155 if bird else .06,front,.03,s*.022)
  if mouse:
   cheek=group('Pouch'+suffix,head,(s*.652,-.555,-.207))
   cheek.rotation_euler.z=s*.44
   drop('Full cheek',cheek,'cream',(0,0,0),(.298,.234,.196),taper=-.06,m=18,steps=11)
   drop('Flush',cheek,'blush',(s*.06,-.218,.014),(.123,.026,.076),angle=s*.18)
   for j in [-1,1]:
    drop('Dimple',cheek,'apricot',(s*(.057+j*.034),-.245,.017),(.011,.006,.032),angle=s*.34,m=8,steps=5)
  else:
   for j in [-1,1]:
    oval('Fleck',head,'shell' if bird else 'rose',s*(bx+j*.032),bz,.012,.025,front,.038,.009*s)
  ear=group('Ear'+suffix,head,(s*.566,0,.412))
  if cat:
   earCup(ear,'shade',[(-.265,-.08),(-.252,.121),(-.098,.397),(.092,.54),(.196,.514),(.295,.377),(.318,.21),(.297,-.141),(.096,-.259)],s,.171)
   for j in [0,1]:
    drop('Ruff',head,'coat',(s*(.861-j*.066),-.089,-.182-j*.139),(.111,.25,.211-j*.029),angle=s*(1.31+j*.32),taper=.59,bend=-s*.063)
    x=.75+j*.033
    oval('Stripes',head,'shade',s*x,.064-j*.125,.109,.03,front,.017,s*.045)
  elif dog:
   rows=spline([(-.855,.01,.018,-.22,.386*s),(-.795,.164,.214,-.22,.393*s),(-.61,.257,.333,-.195,.386*s),(-.365,.227,.338,-.106,.378*s),(-.076,.185,.325,.005,.296*s),(.127,.201,.295,-.01,.187*s),(.22,.187,.195,.017,.092*s),(.258,.014,.018,.03,.061*s)],2)
   loft('Caramel',ear,'shade',rows,18,.955)
   for j in range(2):
    drop('Silky fringe',ear,'shade',(s*(.516+j*.033),-.193,-.401-j*.147),(.104,.174,.243),angle=s*.32,taper=.48,bend=-s*.064)
   # Outer fringe continues below the ears.
   for j in [-1,0,1]:
    x=.99+j*.088
    drop('Ear curl',ear,'shade',(s*(x-.566),-.339,-.677),(.127,.17,.19-j*.021),taper=-.24,bend=s*.036)
  elif hare:
   # One alert ear, one soft lop: the asymmetry reads in silhouette.
   path=([(-.185,-.07),(-.247,.294),(-.187,.689),(-.065,.97),(.116,1.04),(.277,.938),(.309,.722),(.179,.229),(.075,-.065)] if s<0 else
    [(-.15,.012),(-.132,.244),(.109,.298),(.436,.039),(.687,-.501),(.638,-.771),(.426,-.964),(.157,-.856),(.129,-.424)])
   earCup(ear,'coat',path,s,.185)
   ear.rotation_euler.y=-.285 if s<0 else .08
   ear.location.y=.098 if s<0 else -.148
   if s>0:
    for j in range(2):
     drop('Ear fleck',ear,'cream',(.403+.084*j,-.153,-.814+.033*j),(.032,.026,.048),angle=.45)
   else:
    line('Ear fold',ear,'cream',[(.069,-.134,.394),(.026,-.144,.746),(-.116,-.115,.927)],.031,[.15,.92,.12])
  elif mouse:
   earCup(ear,'shade',[(-.21,-.142),(-.255,.11),(-.153,.31),(.059,.432),(.266,.251),(.276,.035),(.172,-.135),(.03,-.179)],s,.131)
  else:
   ear.location=(s*.142,.077,.421)
   for j in range(2):
    drop('Quill',ear,'coat' if j==0 else 'sun',(s*(.033+j*.121),.062,.289-j*.055),(.115,.129,.402-j*.084),angle=s*(.40+j*.315),tilt=-.56,taper=.52,lean=.242,bend=-.091,m=16)
  if cat or mouse:
   for j in range(3 if cat else 2):
    line('Whisker',head,'shade' if cat else 'nose',[(s*.49,front(.49,-.26)-(.093 if mouse else .03),-.244-j*.042),(s*.769,-.758 if mouse else -.649,-.258-j*.082),(s*(1.118-.014*j),-.518,-.18-j*.119)],.009,[.68,1,.15])
 if dog:
  fore=group('Forelock',head,(0,-.237,.559))
  # Three overlapping, swept locks, rooted behind the brow.
  for j in [0,1,2]:
   line('Curl',fore,'honey' if j==1 else 'coat',[(-.342+j*.119,.19,.005),(-.308+j*.161,-.089,.185-j*.017),(-.228+j*.174,-.218,.058-j*.023),(-.046+j*.157,-.34,-.054-j*.051)],.124,[.45,.94,.83,.024],13)
 if cat:
  for i in range(-1,2):
   oval('Bangs',head,'shade',i*.196,.463+abs(i)*.025,.063,.17-abs(i)*.042,front,.019,i*.02)
 if bird:
  crest=group('Crest',head,(0,0,.442))
  for j in [0,1]:
   line('Topknot',crest,'coat' if not j else 'honey',[(0,.024,.01),(.064+j*.093,-.022,.333),(-.062+j*.144,.203,.611-j*.053),(-.336+j*.192,.492,.71-j*.065)],.134,[.885,1,.654,.028],13)
  drop('Jaw',head,'rose',(0,-.737,-.25),(.126,.134,.123),taper=-.49)
  loft('Hooked beak',head,'nectar',spline([(-.268,.01,.024,-.93),(-.226,.058,.068,-.9),(-.165,.16,.145,-.785),(-.077,.173,.147,-.745),(.006,.095,.094,-.718),(.025,.014,.02,-.688)],2),18)
  for s in [-1,1]:drop('Nostril',head,'shade',(s*.063,-.868,-.055),(.018,.014,.012))
 else:
  # A scalloped muzzle and mouth with a distinct expression for each species.
  mz=-.202 if dog else -.214 if hare else -.132 if mouse else -.146
  dep=front(0,mz)-(.112 if dog else .044 if cat else .027)
  w=.203 if dog else .157 if cat else .119 if mouse else .113
  for s in [-1,1]:
   drop('Muzzle',head,'cream',(s*w*.61,dep+.037,mz-.033),(w*1.05,w*.674,w*.759),yaw=s*.14,m=16)
  lip=dep-w*.58+.013
  if dog:
   drop('Mouth',head,'nose',(0,lip+.014,mz-.114),(.107 if dog else .072,.035,.107 if dog else .062),taper=-.37)
   tongue=group('Tongue',head,(0,lip-.022,mz-.127))
   drop('Pant',tongue,'rose',(0,0,-.071),(.09,.034,.113),q=.854,m=15)
   line('Fold',tongue,'apricot',[(0,-.033,-.016),(0,-.035,-.091),(0,-.029,-.149)],.006)
  if mouse:
   for s in [-1,1]:drop('Incisor',head,'milk',(.024*s,lip+.012,mz-.101),(.022,.019,.052),q=.61)
  if hare:
   for s in [-1,1]:drop('Cupid',head,'rose',(s*.036,lip-.018,mz+.039),(.053,.052,.049),angle=s*.22)
  for s in [-1,1]:
   line('Smile',head,'nose',[(0,lip-.012,mz-.003),(s*w*.23,lip-.031,mz-.049),(s*w*.68,lip-.029,mz-.071),(s*w,lip-.013,mz-.025)],.017,[.93,1,.98,.53])
   if dog:
    for x,z in [(.156,.016),(.201,-.015),(.158,-.04)]:
     drop('Freckle',head,'shade',(s*x,lip-.014,mz+z),(.012,.015,.012),m=8,steps=5)
  drop('Nose',head,'nose' if dog else 'rose',(0,lip-.012,mz+.016),(.14 if dog else .071,.082 if dog else .046,.094 if dog else .051),taper=-.41,q=.813,m=18)
  drop('Dew',head,'milk',(-.027,lip-(.093 if dog else .057),mz+.038),(.027 if dog else .015,.006,.011))
 # Sitting haunches, tucked arms, front-facing soles and toe beans.
 # Each stance has its own center of mass, breast and shoulder line.
 shape={
  'milo':[(.012,.14,.133,.209),(.084,.472,.421,.191),(.291,.622,.548,.145),(.533,.571,.539,.034),(.755,.507,.495,-.016),(.996,.423,.461,-.009),(1.191,.051,.06,.017)],
  'british':[(.026,.172,.163,.08),(.081,.441,.39,.044),(.241,.601,.541,.047),(.509,.59,.564,.037),(.716,.508,.532,.022),(.968,.371,.341,.026),(1.09,.031,.03,.022)],
  'lop':[(.017,.095,.113,.173),(.069,.404,.343,.168),(.262,.552,.492,.107),(.503,.49,.467,.069),(.837,.367,.387,.048),(1.08,.284,.297,.026),(1.137,.038,.025,.022)],
  'hamster':[(.024,.129,.096,.099),(.084,.43,.398,.091),(.228,.637,.497,.067),(.446,.713,.541,.048),(.653,.698,.504,.046),(.875,.478,.367,.015),(1.06,.041,.04,.025)],
  'cockatiel':[(.082,.125,.106,.202),(.142,.308,.323,.168),(.256,.454,.478,.079),(.492,.543,.586,.045),(.782,.537,.515,.026),(.98,.41,.434,.057),(1.174,.079,.063,.096)]}[k]
 torsoRows=spline(shape,3)
 loft('Body',torso,'lagoon' if bird else 'coat',torsoRows,26)
 bib=group('Bib',torso,(0,-.28,.501))
 if hare:bib.scale=(.84,.737,1)
 if bird:bib.scale=(1.08,1.03,.91)
 drop('Belly',bib,'cream',(0,0,-.028),(body*.739,.31,.422),taper=.173,q=.947,m=21,steps=12)
 if dog or cat or bird:
  for i in [-2,-1,0,1,2]:
   drop('Chest fringe',bib,'surf' if bird else 'cream',(i*.128,-.258+abs(i)*.033,.092+abs(i)*.055),(.112,.082,.195-.022*abs(i)),taper=-.41,angle=-i*.203,lean=.031,m=10)
 tail=group('Tail',torso,(0,.338,.312))
 if dog or cat:
  if dog:
   line('Curl',tail,'coat',[(.035,0,.101),(.415,.218,-.01),(.812,.159,.059),(1.067,.058,.352),(1.048,-.018,.541)],.188,[.55,.85,1,1,.847],16)
   line('Tail tip',tail,'cream',[(1.06,.027,.433),(1.021,-.025,.624),(.846,-.059,.701),(.761,-.063,.577)],.169,[.904,1,.873,.098],16)
  else:
   line('Swoop',tail,'shade',[(.04,.128,-.05),(.415,.356,-.116),(.865,.337,-.029),(1.14,.186,.258),(1.143,.124,.547),(1.006,.057,.648),(.922,.055,.548)],.148,[.5,.958,1,1,1,1,.938],14)
   drop('Tail tip',tail,'cream',(.918,.055,.528),(.137,.14,.171),angle=.41)
   for z in [0,.201]:
    drop('Bands',tail,'coat',(1.149,.174-z*.229,.314+z),(.158,.159,.068),angle=-.228,tilt=.126)
 elif bird:
  for j in [-1,0,1]:drop('Train',tail,'shade' if j else 'lagoon',(j*.132,.443,-.026),(.133,.09,.537),tilt=-1.44,angle=-j*.13,taper=-.5)
 else:drop('Cotton',tail,'cream',(0,.247,.117),(.24,.232,.217),m=16)
 for s in [-1,1]:
  arm=group('Paw'+('L' if s<0 else 'R'),torso,(s*body*.811,-.132,by*1.143))
  if bird:
   drop('Wing',arm,'shade',(s*.08,.163,-.163),(.185,.311,.441),tilt=.66,taper=-.41,m=16)
   for i in range(4):
    drop('Primaries',arm,'lagoon' if i%2 else 'shade',(s*(.142+i*.022),-.032+i*.112,-.216-i*.018),(.066,.127,.332),tilt=.56,taper=-.45,bend=s*.038)
   for i in range(3):
    drop('Coverts',arm,'cream' if i==0 else 'lagoon',(s*(.179+.024*i),-.077+.086*i,-.128),(.094,.115,.233),tilt=.67,taper=-.4)
   for i in range(3):
    drop('Scallop',arm,'shade' if i==0 else 'lagoon',(s*(.109+.065*i),-.108+i*.044,-.25),(.088,.11,.255-i*.031),tilt=.35,angle=s*(.06-i*.132),taper=-.49)
   for j in range(3):
    drop('Fan',arm,['shade','surf','lagoon'][j],(s*(.065+.088*j),-.166+j*.036,-.278+.075*j),(.086,.121,.256),tilt=.13,angle=s*(-.033-.14*j),taper=-.541,bend=-s*.018,m=11)
    drop('Bar',arm,'cream',(s*(.053+.083*j),-.246+j*.04,-.082-.044*j),(.073,.073,.137),tilt=.44,angle=s*(.109-.21*j),taper=-.517,m=11)
   for j in [-1,0,1]:
    line('Toe',torso,'nectar',[(s*.208,.024,.157),(s*.208+j*.048,-.183,.122),(s*.208+j*.104,-.357,.131),(s*.208+j*.13,-.447+.026*abs(j),.046)],.075,[1,1,.8,.38],10)
  elif dog:
   # Upright puppy stance: shoulder to wrist and broad grounded forefoot.
   drop('Haunch',torso,'coat',(s*.512,.153,.302),(.243,.387,.293),angle=s*.164,taper=.152,m=16)
   drop('Rear paw',torso,'cream',(s*.598,-.083,.116),(.175,.241,.123),yaw=s*.46)
   loft('Foreleg',arm,'coat',spline([(-.655,.102,.118,-.309,-.181*s),(-.51,.161,.155,-.281,-.163*s),(-.232,.138,.154,-.221,-.114*s),(-.031,.173,.181,-.114,-.062*s),(.113,.116,.127,-.035,-.096*s),(.192,.018,.021,.024,-.109*s)],2),16)
   drop('Sock',arm,'cream',(-s*.171,-.32,-.592),(.175,.212,.163),taper=.228,m=16)
   for j in [-1,0,1]:
    drop('Toe',arm,'cream',(-s*.179+.102*j,-.477+.033*abs(j),-.658),(.083,.135,.101),q=.847,m=11)
  else:
   # Thumb and front paw taper from the shoulder to the soft cuff.
   drop('Haunch',torso,'coat',(s*body*.76,.047,.343),(.273,.386,.329),taper=.11,m=16)
   px=(.469 if mouse else .417 if hare else .407)*s
   pad=group('Heel',torso,(px,-.324,.211 if not mouse else .143))
   pad.rotation_euler=(.541 if hare else .397,-.272*s,.189*s)
   if mouse:pad.scale=(.662,.702,.609)
   if cat:pad.scale=(.897,.892,.867)
   if hare:
    pad.scale=(.979,1.13,1.117)
    pad.rotation_euler=(.482,-.267*s,.253*s)
    pad.location=(px,-.418,.299)
    drop('Thigh',torso,'coat',(s*.434,.085,.322),(.28,.463,.354),angle=-s*.24,taper=.167,m=18)
   drop('Sole',pad,'cream',(0,.021,.014),(.21,.226,.318 if hare else .243),q=.916,taper=-.069,m=16)
   drop('Pad',pad,'blush' if not dog else 'shade',(0,-.194,-.045),(.1,.032,.08),q=.812)
   for j in [-1,0,1]:
    drop('Toe',pad,'cream',(j*.106,-.094,.139+(hare*.069)-.038*abs(j)),(.089,.136,.118),angle=j*.174,m=10)
    drop('Bean',pad,'blush' if not dog else 'shade',(j*.096,-.22,.139+hare*.039-.038*abs(j)),(.039,.019,.046),m=10,steps=6)
   if mouse:
    line('Arm',arm,'coat',[(0,0,.088),(0,-.194,-.064),(-.154*s,-.387,-.112),(-.299*s,-.46,-.158)],.126,[.7,1,.851,.71],11)
    drop('Palm',arm,'shell',(-s*.299,-.502,-.156),(.105,.089,.1))
    for j in [-1,0,1]:drop('Finger',arm,'shell',(-s*.348,-.546,-.161+j*.056),(.079,.046,.033),angle=-s*.15,m=9)
   elif cat and s<0:
    # A waving paw with a big central pad and three toes.
    line('Upper arm',arm,'coat',[(.117,-.073,.061),(-.033,-.326,-.147),(-.175,-.409,-.132),(-.326,-.468,.056)],.146,[.76,1,1,.83],14)
    paw=group('Wave',arm,(-.336,-.493,.096))
    drop('Palm',paw,'cream',(0,0,0),(.192,.137,.186),q=.885,m=16)
    drop('Palm heart',paw,'blush',(0,-.133,-.038),(.088,.023,.064),m=14)
    for j in [-1,0,1]:
     drop('Tip',paw,'cream',(j*.113,-.008,.151-.046*abs(j)),(.082,.128,.09),angle=j*.21)
     drop('Bean',paw,'blush',(j*.108,-.129,.132-.047*abs(j)),(.041,.023,.044))
   elif hare:
    line('Forearm',arm,'coat',[(0,.072,.082),(-s*.044,-.16,-.067),(-s*.135,-.327,-.137),(-s*.259,-.413,-.175)],.14,[.73,1,.974,.867],13)
    drop('Folded paw',arm,'cream',(-s*.296,-.407,-.208),(.129,.149,.174),angle=s*.37,q=.956,m=15)
    for j in [-1,1]:
     line('Crease',arm,'shell',[(j*.031-s*.317,-.541,-.195),(j*.031-s*.312,-.55,-.249),(j*.031-s*.345,-.508,-.311)],.007)
   else:
    drop('Arm',arm,'coat',(-s*.108,-.229,-.134),(.161,.182,.323),angle=s*.49,tilt=-.567,bend=s*.022,taper=.053,m=16)
    drop('Mitten',arm,'cream',(-s*.231,-.391,-.296),(.149,.154,.139),angle=s*.212,q=.894,m=14)
    for j in [-1,1]:
     line('Dimple',arm,'shell',[(j*.034-s*.231,-.516,-.271),(j*.035-s*.234,-.532,-.318),(j*.036-s*.24,-.49,-.378)],.008)
 if mouse:
  snack=group('Snack',torso,(0,-.622,.344))
  drop('Seed',snack,'shade',(0,0,0),(.183,.147,.301),taper=.315,angle=-.084,q=.85,m=19)
  for i in [-2,-1,0,1,2]:
   line('Seed stripe',snack,'shell' if i%2 else 'honey',[(i*.022-.022,-.059,.253),(i*.047,-.148+abs(i)*.013,.037),(i*.054+.011,-.133+abs(i)*.012,-.156),(i*.021+.021,-.061,-.269)],.012)
 # Batch rigid material islands under their original moving groups.
 batches={}
 for o in scene.objects:
  if o.type=='MESH' and len(o.data.materials)==1 and not o.name.startswith('Glint'):
   batches.setdefault((o.parent,o.data.materials[0]),[]).append(o)
 B.ops.object.select_all(action='DESELECT')
 for items in batches.values():
  if len(items)<2:continue
  for o in items:o.select_set(True)
  B.context.view_layer.objects.active=items[0]
  B.ops.object.join()
  items[0].select_set(False)
 scene.view_layers[0].update()
 B.ops.export_scene.gltf(filepath=root+'/'+k+'.glb',export_format='GLB',export_apply=True,export_yup=True,export_cameras=False,export_lights=False,export_animations=False)
 def aim(o,z):o.rotation_euler=(Vector((0,0,z))-o.location).to_track_quat('-Z','Y').to_euler()
 B.ops.object.camera_add(location=(1.94,-11,2.558))
 scene.camera=B.context.object;scene.camera.data.type='ORTHO'
 scene.camera.data.ortho_scale={'lop':3.241,'cockatiel':2.98,'hamster':2.44}.get(k,2.836)
 aim(scene.camera,{'lop':1.413,'cockatiel':1.286,'hamster':1.016}.get(k,1.218))
 for pos,w,c,size in [((-3,-4,6),515,(1,.899,.8),3.5),((3,-1,4),224,(.69,.84,1),3),((.8,2.53,3),458,(1,.765,.45),2.4),((0,-4,1),71,(1,.8,.695),3)]:
  B.ops.object.light_add(type='AREA',location=pos)
  o=B.context.object;o.data.energy=w;o.data.size=size;o.data.color=c;aim(o,1)
 scene.world.use_nodes=True
 scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.399,.335,.481,1)
 scene.view_settings.look='AgX - Medium High Contrast'
 scene.render.engine='CYCLES';scene.cycles.samples=5 if proof else 36;scene.cycles.use_denoising=False
 scene.render.film_transparent=True;scene.render.resolution_x=scene.render.resolution_y=304 if proof else 512;scene.render.resolution_percentage=100
 scene.render.filepath=root+'/'+k+'.webp';scene.render.image_settings.file_format='WEBP';scene.render.image_settings.color_mode='RGBA';scene.render.image_settings.quality=94
 B.ops.render.render(write_still=True)
for k in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else palette):make(k)
