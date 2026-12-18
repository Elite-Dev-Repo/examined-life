// Philosopher + level data. type: platform | guide | quiz | order | dodge | balance
export const PHIL=[
{name:"THALES",dates:"c. 624–546 BC · Miletus",color:"#38bdf8",ability:"Water-born: falls slowly, jumps higher",desc:"The first philosopher. Everything, he said, comes from water.",levels:[
 {t:"Water Is the Origin",type:"platform",story:"All things are water, Thales declared. Cross the flooded shore and gather the first principles.",obj:"Collect 3 idea-orbs, reach the gate"},
 {t:"Predicting the Eclipse",type:"quiz",story:"Thales predicted a solar eclipse and stunned Ionia. Read the heavens.",obj:"Answer 3 questions",q:[
   ["Thales said the origin (arche) of all things is…",["Fire","Water","Air","Number"],1,"Water: it nourishes, flows, and takes every shape."],
   ["What did Thales famously predict?",["An earthquake","A solar eclipse","A comet","The tides"],1,"The eclipse of 585 BC ended a war."],
   ["Thales measured a pyramid's height using…",["A ladder","Its shadow","A rope and pulley","Guesswork"],1,"When his shadow equalled his height, he measured the pyramid's."]]},
 {t:"The Magnet Has a Soul",type:"dodge",story:"A magnet moves iron, so it must have a soul, said Thales. Gather the iron filings it draws.",obj:"Collect 8 filings, dodge the sparks"},
 {t:"The Triangle Theorem",type:"order",story:"Geometry begins here: any angle in a semicircle is a right angle. Build the proof.",obj:"Click the proof steps in order",items:["Draw a circle","Mark the diameter","Place a point on the circle","The angle is a right angle"]},
 {t:"Earth Floats on Water",type:"guide",story:"The earth floats like a log on a vast sea. Lead the sailors of Miletus to safe harbour.",obj:"Lead 3 sailors to the gate"}]},
{name:"PLATO",dates:"c. 428–348 BC · Athens",color:"#a3e635",ability:"Form-sight: hidden platforms glow",desc:"Reality is shadows. The real world is the world of Forms.",levels:[
 {t:"The Allegory of the Cave",type:"platform",story:"Chained since birth, you watch shadows on a wall. Break free and climb toward the light.",obj:"Collect 3 idea-orbs, escape to the gate"},
 {t:"Leading Them Out",type:"guide",story:"Your eyes burn in the sun, but you return. Lead the prisoners up the steep path to daylight.",obj:"Lead 3 prisoners to the gate"},
 {t:"The Realm of Forms",type:"dodge",story:"Beyond the cave lie the perfect Forms: the Circle itself, the Good itself. Gather them.",obj:"Collect 8 Forms, dodge the shadows"},
 {t:"The Philosopher-King",type:"quiz",story:"Cities will never rest, Plato wrote, until philosophers rule as kings. Govern wisely.",obj:"Answer 3 questions",q:[
   ["In Plato's city, who should rule?",["The richest","The strongest","Philosopher-kings","The poets"],2,"Those who know the Good should govern."],
   ["The soul's three parts are reason, spirit and…",["Appetite","Memory","Imagination","Habit"],0,"Reason, spirit, appetite — each with its virtue."],
   ["Plato's Academy was founded near…",["Sparta","Athens","Delphi","Corinth"],1,"Just outside Athens, c. 387 BC."]]},
 {t:"The Divided Line",type:"order",story:"From shadows to images, to things, to Forms, to the Good. Ascend the line of knowledge.",obj:"Click the stages in ascending order",items:["Shadows","Reflections","Physical things","Mathematical objects","The Forms","The Good"]}]}
,
{name:"SOCRATES",dates:"c. 470–399 BC · Athens",color:"#fbbf24",ability:"Elenchus: wrong answers fade in debates",desc:"He knew one thing: that he knew nothing. Athens killed him for asking.",levels:[
 {t:"Questioning the Agora",type:"quiz",story:"What is justice? What is courage? Socrates stops Athenians and asks until their certainty cracks.",obj:"Answer 3 questions",q:[
   ["Socrates claimed his wisdom was…",["Knowing everything","Knowing he knew nothing","Secret knowledge","Poetry"],1,"'I know that I know nothing.'"],
   ["His method of questioning is called…",["Rhetoric","The elenchus","Dialectic of nature","Sophistry"],1,"Cross-examination that exposes contradiction."],
   ["Socrates wrote…",["Dialogues","Poems","Nothing at all","Laws"],2,"Plato wrote him down; Socrates wrote nothing."]]},
 {t:"The Gadfly",type:"dodge",story:"'I am the gadfly on the horse of Athens.' Sting the city awake, dodge its swats.",obj:"Collect 8 awakenings, dodge the swats"},
 {t:"The Daimonion",type:"platform",story:"A divine sign warns Socrates when he is about to err. Follow its whispers through the streets.",obj:"Collect 3 idea-orbs, reach the gate"},
 {t:"The Trial",type:"quiz",story:"Charged with corrupting the youth and impiety, Socrates defends himself before 501 jurors.",obj:"Answer 3 questions",q:[
   ["The charges against Socrates were impiety and…",["Theft","Corrupting the youth","Treason","Murder"],1,"Both charges carried the death penalty."],
   ["His defence speech is recorded in Plato's…",["Republic","Apology","Phaedo","Symposium"],1,"The Apology — 'apologia' means defence."],
   ["Offered exile, Socrates chose…",["Exile","Escape","To obey the law","Silence"],2,"He would not break Athens' laws, even unjust ones."]]},
 {t:"The Hemlock",type:"guide",story:"Condemned, he drinks the hemlock calmly and leads his friends' grief toward philosophy itself.",obj:"Lead 3 friends to the gate"}]}
,
{name:"ARISTOTLE",dates:"384–322 BC · Stagira",color:"#fb923c",ability:"Golden mean: an extra heart",desc:"Plato's student, Alexander's tutor. He catalogued everything that exists.",levels:[
 {t:"The Categories",type:"order",story:"Everything that is can be sorted: substance, quantity, quality, relation… Sort being itself.",obj:"Click the categories in order",items:["Substance","Quantity","Quality","Relation","Place","Time"]},
 {t:"The Syllogism",type:"quiz",story:"All men are mortal. Socrates is a man. Therefore… Logic is born.",obj:"Answer 3 questions",q:[
   ["All men are mortal; Socrates is a man; therefore…",["Socrates is Greek","Socrates is mortal","Men are Socrates","Nothing follows"],1,"The classic syllogism."],
   ["A syllogism has how many premises?",["One","Two","Three","Four"],1,"Major and minor premise, then conclusion."],
   ["Aristotle's logic works are called the…",["Organon","Physics","Ethics","Poetics"],0,"The Organon — 'the instrument' of thought."]]},
 {t:"The Golden Mean",type:"balance",story:"Courage is the mean between cowardice and recklessness. Hold the balance.",obj:"Press SPACE in the green zone, 5 times"},
 {t:"The Four Causes",type:"order",story:"To explain a statue: its marble, its shape, its sculptor, its purpose. Name the causes.",obj:"Click the causes in order",items:["Material cause","Formal cause","Efficient cause","Final cause"]},
 {t:"Walking the Lyceum",type:"guide",story:"Aristotle taught while walking. Lead your students through the colonnade, thinking aloud.",obj:"Lead 3 students to the gate"}]}
,
{name:"SIMONE DE BEAUVOIR",dates:"1908–1986 · Paris",color:"#a78bfa",hair:true,ability:"Freedom-dash: SHIFT to dash, paths reveal",desc:"Existence precedes essence. No one is born a woman — one becomes one.",levels:[
 {t:"Existence Precedes Essence",type:"platform",story:"You are not born with a fixed nature. You make yourself, act by act. Cross Paris and gather your choices.",obj:"Collect 3 idea-orbs, reach the gate"},
 {t:"The Other",type:"dodge",story:"Woman is made the Other, defined against man. Dodge the Gaze that fixes you as an object.",obj:"Collect 8 selves, dodge the Gaze"},
 {t:"Bad Faith",type:"quiz",story:"Bad faith denies your freedom, pretending you had no choice. See through the excuses.",obj:"Answer 3 questions",q:[
   ["'One is not born, but rather becomes, a woman' means gender is…",["Biology alone","Made by society","An illusion","Fixed at birth"],1,"Femininity is constructed, not given."],
   ["Bad faith is…",["Lying to others","Denying your own freedom","Having no faith","Breaking a promise"],1,"Pretending you are a thing, not a freedom."],
   ["Beauvoir's great work of 1949 is…",["Being and Nothingness","The Second Sex","The Ethics of Ambiguity","Memoirs"],1,"The Second Sex mapped how woman became the Other."]]},
 {t:"Ethics of Ambiguity",type:"balance",story:"Freedom is ambiguous: yours, and bound up with everyone else's. Hold the balance between self and other.",obj:"Press SPACE in the green zone, 5 times"},
 {t:"Freedom — Boss: The Gaze",type:"guide",story:"The Gaze still watches, turning people into objects. Defy it: lead three women out of its shadow into freedom.",obj:"Lead 3 women to the gate"}]}
,
{name:"BERTRAND RUSSELL",dates:"1872–1970 · Wales",color:"#f472b6",ability:"Logic: +20s on every timer",desc:"Logician, pacifist, Nobel laureate. He rebuilt mathematics from logic.",levels:[
 {t:"The Barber Paradox",type:"quiz",story:"The barber shaves all who do not shave themselves. Who shaves the barber?",obj:"Answer 3 questions",q:[
   ["If the barber shaves himself, then by the rule he…",["Must shave himself","Must not shave himself","Is bald","Quits"],1,"A contradiction either way — the paradox."],
   ["Russell's paradox concerns the set of sets that…",["Are infinite","Do not contain themselves","Contain numbers","Are empty"],1,"Does it contain itself? Contradiction."],
   ["Russell co-wrote Principia Mathematica with…",["Frege","Whitehead","Wittgenstein","Gödel"],1,"Alfred North Whitehead, 1910–13."]]},
 {t:"Theory of Descriptions",type:"platform",story:"'The present King of France is bald' — but there is none. Untangle language itself.",obj:"Collect 3 idea-orbs, reach the gate"},
 {t:"Logical Atomism",type:"dodge",story:"The world is made of atomic facts. Gather the atoms of logic before they scatter.",obj:"Collect 8 atoms, dodge the fallacies"},
 {t:"Russell's Teapot",type:"balance",story:"A teapot orbits the sun, too small to see. The burden of proof is on the claimant.",obj:"Press SPACE in the green zone, 5 times"},
 {t:"The Peace March",type:"guide",story:"Jailed for opposing one war, marching against another at 89. Lead the marchers on.",obj:"Lead 3 marchers to the gate"}]}
];
