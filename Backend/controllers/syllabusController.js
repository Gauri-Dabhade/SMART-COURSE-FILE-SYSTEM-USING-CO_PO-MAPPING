const pdf = require("pdf-parse");
const Mapping = require("../models/mappingModel");
const xlsx = require("xlsx");


exports.processSyllabus = async (req, res) => {

try {

if (!req.files || !req.files.syllabusFile) {
return res.status(400).json({ message: "No syllabus file uploaded" });
}

const { subject, year, department } = req.body;

/* ---------------------------
READ PDF
--------------------------- */

const data = await pdf(req.files.syllabusFile[0].buffer);

const text = data.text;

const lines = text.split("\n").map(l => l.trim()).filter(l => l);


/* ---------------------------
EXTRACT COURSE OUTCOMES
--------------------------- */

const courseOutcomes = [];

lines.forEach(line => {

const match = line.match(/^CO([0-9])\s*:\s*(.*)/i);

if (match) {

courseOutcomes.push({
number: `CO${match[1]}`,
description: match[2]
});

}

});
/* ---------------------------
BLOOM TAXONOMY DETECTION
--------------------------- */

const bloomKeywords = {
1:["define","list","identify","recall"],
2:["explain","describe","summarize","classify"],
3:["apply","implement","use","execute"],
4:["analyze","compare","differentiate","examine"],
5:["evaluate","justify","validate","criticize"],
6:["design","develop","create","construct"]
};

const bloomLevels={
1:"Remember",
2:"Understand",
3:"Apply",
4:"Analyze",
5:"Evaluate",
6:"Create"
};

function getBloomLevel(text){

text=text.toLowerCase();

for(let level=6;level>=1;level--){

for(const word of bloomKeywords[level]){

if(text.includes(word)) return level;

}

}

return 1;

}

const bloomSheet=[["CO","Description","Bloom Level","Category"]];

courseOutcomes.forEach(co=>{

const level=getBloomLevel(co.description);

bloomSheet.push([
co.number,
co.description,
level,
bloomLevels[level]
]);

});

/* ---------------------------
STATIC PROGRAM OUTCOMES (COMPUTER DEPT)
--------------------------- */

const programOutcomes = [

{ key:"PO1", description:" Engineering knowledge Apply the knowledge of mathematics, science, Engineering fundamentals, and an Engineering specialization to the solution of complex Engineering problems"},

{ key:"PO2", description:"Problem analysis Identify,  formulate,  review  research  literature  and  analyze complex  Engineering problems    reaching substantiated    conclusions    using    first    principles    of mathematics, natural sciences and Engineering" },

{ key:"PO3", description:" Design / Development of Solutions Design   solutions   for   complex   Engineering   problems   and   design   system components   or   processes   that   meet   the   specified   needs   with   appropriate consideration  for  the  public " },

{ key:"PO4", description:" Conduct Investigations of Complex Problems Use   research-based   knowledge   and   research   methods including   design   of experiments, analysis and interpretation of data, and synthesis of the information to provide valid conclusions." },

{ key:"PO5", description:" Modern Tool Usage Create,   select,   and   apply   appropriate   techniques,   resources,   and   modern Engineering   and   IT tools   including   prediction   and   modeling   to   complex Engineering activities with an understanding of the limitations." },

{ key:"PO6", description:" The Engineer and Society Apply reasoning informed by the contextual knowledge to assess societal, health, safety,  legal  and cultural  issues  and  the  consequent  responsibilities  relevant  to the professional engineering practice." },

{ key:"PO7", description:" Environment and Sustainability Understand  the  impact  of  the  professional  Engineering  solutions  in  societal  and Environmental  contexts,  and  demonstrate  the  knowledge  of,  and  need  for sustainable development." },

{ key:"PO8", description:"Ethics Apply  ethical  principles  and  commit  to  professional  ethics  and  responsibilities and norms of Engineering practice." },

{ key:"PO9", description:" Individual and Team Work Function  effectively  as  an individual,  and  as  a  member  or  leader  in  diverse teams, and in multidisciplinary settings." },

{ key:"PO10", description:" Communication Skills Communicate    effectively    on    complex    Engineering    activities    with    the Engineering  community  and  with  society  at  large,  such  as,  being able  to comprehend   and   write   effective   reports   and   design   documentation,   make effective presentations, and give and receive clear instructions." },

{ key:"PO11", description:" Project Management and Finance Demonstrate  knowledge  and  understanding  of  Engineering  and management principles and apply these to one’s own work, as a member and leader in a team, to manage projects and in multidisciplinary Environments." },

{ key:"PO12", description:" Life-long Learning Recognize  the  need  for,  and  have  the  preparation  and  ability  to  engage  in independent  and  life-long  learning  in  the  broadest  context  of  technological change" }

];

/* ---------------------------
STATIC PSO (COMPUTER DEPT)
--------------------------- */

const programSpecificOutcomes = [

{
key:"PSO1",
description:" Professional  Skills-The  ability  to  understand,  analyze  and develop  computer  programs  in  the  areas related to algorithms, system software, multimedia, web design, big data analytics, and networking for efficient design of computer-based systems of varying complexities"
},

{
key:"PSO2",
description:" Problem-Solving  Skills- The ability  to  apply  standard  practices  and  strategies  in  software  project development  using  open-ended  programming  environments  to  deliver  a  quality  product  for  business success"
},

{
key:"PSO3",
description:"Successful Career and Entrepreneurship- The ability to employ modern computer languages, environments and platforms in creating innovative career paths to be an entrepreneur and to have a zest for higher studies."
}

];


/* ---------------------------
GENERATE CO-PO MAPPING USING DESCRIPTION
--------------------------- */

const poList = programOutcomes.map(po => po.key);

const mappingMatrix = {};

courseOutcomes.forEach(co => {

const coKey = co.number;
mappingMatrix[coKey] = {};

const coWords = co.description.toLowerCase().split(" ");

programOutcomes.forEach(po => {

const poWords = po.description.toLowerCase().split(" ");

const commonWords = coWords.filter(word => poWords.includes(word)).length;

let correlation = 0;

if(commonWords >= 3) correlation = 3;
else if(commonWords === 2) correlation = 2;
else if(commonWords === 1) correlation = 1;
else correlation = 0;

mappingMatrix[coKey][po.key] = correlation;

});

});

/* ---------------------------
CO-PO JUSTIFICATION SHEET
--------------------------- */
const justificationSheet = [
["CO No","PO/PSO Mapped","Level","Justification of Mapping"]
];

Object.keys(mappingMatrix).forEach(co => {

const coDesc = courseOutcomes.find(c => c.number === co)?.description || "";

poList.forEach(po => {

const level = mappingMatrix[co][po];

if(level > 0){

let text = "";

/* HIGH CORRELATION */
if(level === 3){

text =
`The course outcome emphasizes the ability to ${coDesc.toLowerCase()}, enabling students to apply engineering knowledge, analytical thinking and domain-specific skills to address complex technical problems. This competency strongly contributes to the development of this program outcome.`;

}

/* MODERATE CORRELATION */
else if(level === 2){

text =
`Through learning activities focused on ${coDesc.toLowerCase()}, students develop analytical understanding and problem-solving capability that moderately supports achievement of this program outcome.`;

}

/* LOW CORRELATION */
else if(level === 1){

text =
`The course introduces fundamental concepts related to ${coDesc.toLowerCase()}, providing initial exposure that slightly contributes to the competencies associated with this program outcome.`;

}

justificationSheet.push([
co,
po,
level,
text
]);

}

});

});


/* ---------------------------
READ MARKS FILE
--------------------------- */

let marksData = [];

if (req.files.marksFile) {

const marksWorkbook = xlsx.read(req.files.marksFile[0].buffer, { type: "buffer" });

const marksSheet = marksWorkbook.Sheets[marksWorkbook.SheetNames[0]];

marksData = xlsx.utils.sheet_to_json(marksSheet);

}

/* ---------------------------
READ COURSE EXIT SURVEY
--------------------------- */

let surveyData = [];

if (req.files?.surveyFile) {

  const surveyWorkbook = xlsx.read(
    req.files.surveyFile[0].buffer,
    { type: "buffer" }
  );

  const surveySheet =
    surveyWorkbook.Sheets[
      surveyWorkbook.SheetNames[0]
    ];

  surveyData =
    xlsx.utils.sheet_to_json(surveySheet);

}
/* ---------------------------
QUESTION → CO MAP
--------------------------- */

const questionCO = {
"Q1 (out of 5)": "CO1",
"Q2 (out of 5)": "CO2",
"Q3 (out of 5)": "CO3",
"Q4 (out of 5)": "CO4",
"Q5 (out of 5)": "CO5",
"Q6 (out of 5)": "CO6"
};


/* ---------------------------
CO ATTAINMENT
--------------------------- */
const coAttainment = {};
const coTotal = {};
const coCount = {};

Object.keys(mappingMatrix).forEach(co => {
coAttainment[co] = 0;
});

if(marksData.length){

Object.values(questionCO).forEach(co => {
coTotal[co] = 0;
coCount[co] = 0;
});

marksData.forEach(row => {

Object.keys(questionCO).forEach(q => {

const co = questionCO[q];

const marks = Number(row[q]) || 0;

coTotal[co] += marks;
coCount[co] += 1;

});

});

Object.keys(mappingMatrix).forEach(co => {

const avg = coTotal[co] / (coCount[co] || 1);

coAttainment[co] = Number((avg / 5 * 3).toFixed(2));

});

}



/* ---------------------------
PO DIRECT
--------------------------- */

const poSum = {};
const weightSum = {};

poList.forEach(po=>{
poSum[po]=0;
weightSum[po]=0;
});

Object.keys(mappingMatrix).forEach(co=>{

poList.forEach(po=>{

const weight = mappingMatrix[co][po];

poSum[po] += weight * coAttainment[co];
weightSum[po] += weight;

});

});

const poDirect = {};

poList.forEach(po=>{
poDirect[po] = weightSum[po]===0 ? 0 : poSum[po]/weightSum[po];
});
/* ---------------------------
PO INDIRECT ATTAINMENT
--------------------------- */

const poIndirect = {};

poList.forEach(po => {

  if (surveyData.length > 0) {

    const ratings = surveyData
      .map(row => Number(row[po]) || 0)
      .filter(value => value > 0);

    const averageRating =
      ratings.reduce((sum, rating) => sum + rating, 0) /
      (ratings.length || 1);

    poIndirect[po] = Number(
      ((averageRating / 5) * 3).toFixed(2)
    );

  } else {

    poIndirect[po] = 0;

  }

});


/* ---------------------------
PO INDIRECT SHEET
--------------------------- */

const poIndirectSheet = [
  ["PO", "Average Rating", "Indirect Attainment"]
];

poList.forEach(po => {

  const ratings = surveyData
    .map(row => Number(row[po]) || 0)
    .filter(value => value > 0);

  const averageRating =
    ratings.length > 0
      ? ratings.reduce((sum, rating) => sum + rating, 0) /
        ratings.length
      : 0;

  poIndirectSheet.push([
    po,
    Number(averageRating.toFixed(2)),
    poIndirect[po]
  ]);

});
/* ---------------------------
FINAL PO
--------------------------- */

const poFinal={};

poList.forEach(po=>{
poFinal[po]=(0.8*poDirect[po])+(0.2*poIndirect[po]);
});


/* ---------------------------
SAVE DATABASE
--------------------------- */

await Mapping.findOneAndUpdate(
{subjectCode:subject?.toUpperCase()||"UNKNOWN"},
{
subjectCode:subject?.toUpperCase()||"UNKNOWN",
year,
department,
mappings:courseOutcomes
},
{new:true,upsert:true}
);
/* ---------------------------
STATIC BLOOM TAXONOMY TABLE
--------------------------- */

const bloomTaxonomySheet = [
["Level","Particulars"],

["1-Remember",
"Recall facts and basic Concepts (Define, describe, duplicate, enumerate, examine, identify, label, list, locate, match, memorize, name, observe, omit, quote, read, recall, recite, recognize, record, repeat, reproduce, retell, select, state, tabulate, tell, visualize etc.)"],

["2-Understand",
"Explain ideas or concepts (Ask, associate, cite, classify, compare, contrast, convert, describe, differentiate, discover, discuss, distinguish, estimate, explain, express, extend, generalize, give examples, group, identify, illustrate, indicate, infer, interpret, judge, observe, order, paraphrase, predict, relate, report, represent, research, restate, review, rewrite, select, show, summarize, trace, transform, translate etc.)"],

["3-Apply",
"Use information in new situations (Act, administer, apply, articulate, calculate, change, chart, choose, collect, complete, compute, construct, determine, develop, discover, dramatize, employ, establish, examine, experiment, explain, illustrate, interpret, judge, manipulate, modify, operate, practice, predict, prepare, produce, record, relate, report, schedule, simulate, sketch, solve, teach, transfer, write etc.)"],

["4-Analyze",
"Draw connection among ideas (Advertise, analyze, appraise, calculate, categorize, classify, compare, conclude, connect, contrast, correlate, criticize, deduce, devise, diagram, differentiate, discriminate, dissect, distinguish, divide, estimate, evaluate, experiment, explain, focus, illustrate, infer, order, organize, plan, prioritize, select, subdivide, survey, test etc.)"],

["5-Evaluate",
"Justify a stand or decision (Appraise, argue, assess, choose, compare, conclude, consider, convince, criticize, critique, debate, decide, defend, discriminate, distinguish, editorialize, estimate, evaluate, find errors, grade, judge, justify, measure, order, persuade, predict, rank, rate, recommend, reframe, score, select, summarize, support, test, weigh etc.)"],

["6-Create",
"Produce new or original work (Adapt, anticipate, assemble, collaborate, combine, compile, compose, construct, create, design, develop, devise, express, facilitate, formulate, generalize, hypothesize, infer, integrate, intervene, invent, justify, manage, modify, negotiate, originate, plan, prepare, produce, propose, rearrange, recognize, report, revise, rewrite, role-play, simulate, solve, speculate, structure, test, validate, write etc.)"]
];

/* ---------------------------
GENERATE EXCEL
--------------------------- */

const wb = xlsx.utils.book_new();

xlsx.utils.book_append_sheet(
wb,
xlsx.utils.aoa_to_sheet(bloomTaxonomySheet),
"Bloom_Taxonomy_sheet"
);


xlsx.utils.book_append_sheet(
wb,
xlsx.utils.json_to_sheet(courseOutcomes),
"Course_Outcomes"
);

xlsx.utils.book_append_sheet(
wb,
xlsx.utils.json_to_sheet(programOutcomes),
"POs"
);

xlsx.utils.book_append_sheet(
wb,
xlsx.utils.json_to_sheet(programSpecificOutcomes),
"PSOs"
);

xlsx.utils.book_append_sheet(
wb,
xlsx.utils.aoa_to_sheet(bloomSheet),
"Bloom_Level"
);
const mapSheet=[["CO",...poList]];

const poTotals={};
const poCounts={};

poList.forEach(po=>{
poTotals[po]=0;
poCounts[po]=0;
});

Object.keys(mappingMatrix).forEach(co=>{

const row=[co];

poList.forEach(po=>{

const value=mappingMatrix[co][po];

row.push(value);

poTotals[po]+=value;
poCounts[po]+=1;

});

mapSheet.push(row);

});

/* ADD AVERAGE ROW */

const avgRow=["Average"];

poList.forEach(po=>{

const avg=(poTotals[po]/(poCounts[po]||1)).toFixed(2);

avgRow.push(Number(avg));

});

mapSheet.push(avgRow);



xlsx.utils.book_append_sheet(
wb,
xlsx.utils.aoa_to_sheet(mapSheet),
"CO_PO_Mapping"
);

xlsx.utils.book_append_sheet(
wb,
xlsx.utils.aoa_to_sheet(justificationSheet),
"CO_PO_Justification"
);


const coSheet=[["CO","Attainment"]];

Object.keys(coAttainment).forEach(co=>{
coSheet.push([co,coAttainment[co]]);
});

xlsx.utils.book_append_sheet(
wb,
xlsx.utils.aoa_to_sheet(coSheet),
"CO_Attainment"
);


const copoSheet=[["CO",...poList]];

Object.keys(mappingMatrix).forEach(co=>{

const row=[co];

poList.forEach(po=>{
row.push(Number((mappingMatrix[co][po]*coAttainment[co]).toFixed(2)));
});

copoSheet.push(row);

});

xlsx.utils.book_append_sheet(
wb,
xlsx.utils.aoa_to_sheet(copoSheet),
"CO_PO_Attainment"
);


const poDirectSheet=[["PO","Direct"]];

poList.forEach(po=>{
poDirectSheet.push([po,Number(poDirect[po].toFixed(2))]);
});

xlsx.utils.book_append_sheet(
wb,
xlsx.utils.aoa_to_sheet(poDirectSheet),
"PO_Direct_Attainment"
);


const finalSheet=[["PO","Direct","Indirect","Final"]];

poList.forEach(po=>{
finalSheet.push([
po,
Number(poDirect[po].toFixed(2)),
poIndirect[po],
Number(poFinal[po].toFixed(2))
]);
});

xlsx.utils.book_append_sheet(
wb,
xlsx.utils.aoa_to_sheet(finalSheet),
"Final_PO_Attainment"
);





/* MARKS SHEET */

if(marksData.length){

const marksSheetExcel=xlsx.utils.json_to_sheet(marksData);

xlsx.utils.book_append_sheet(
wb,
marksSheetExcel,
"Marks"
);

}
if (surveyData.length) {

  const surveyExcelSheet =
    xlsx.utils.json_to_sheet(surveyData);

  xlsx.utils.book_append_sheet(
    wb,
    surveyExcelSheet,
    "Course_Exit_Survey"
  );

}


/* SEND FILE */

res.setHeader(
"Content-Disposition",
`attachment; filename="Generated_${subject||"Syllabus"}.xlsx"`
);

res.setHeader(
"Content-Type",
"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
);

const buffer=xlsx.write(wb,{type:"buffer",bookType:"xlsx"});

res.send(buffer);

}

catch(err){

console.error(err);

res.status(500).json({
message:"Error processing syllabus",
error:err.message
});

}

};