const xlsx = require("xlsx");

function generateExcelReport(mappingMatrix) {

  const workbook = xlsx.utils.book_new();

  const coList = Object.keys(mappingMatrix);
  const poList = Object.keys(mappingMatrix[coList[0]]);

  /*
  --------------------------------
  SHEET 1 : CO PO MAPPING
  --------------------------------
  */

  const mappingSheet = [["CO", ...poList]];

  coList.forEach(co => {

    const row = [co];

    poList.forEach(po => {
      row.push(mappingMatrix[co][po] || 0);
    });

    mappingSheet.push(row);

  });

  const wsMapping = xlsx.utils.aoa_to_sheet(mappingSheet);
  xlsx.utils.book_append_sheet(workbook, wsMapping, "CO_PO_Mapping");



  /*
  --------------------------------
  SHEET 2 : CO ATTAINMENT
  --------------------------------
  */

  const coAttainment = {};

  const coSheet = [["CO", "Attainment"]];

  coList.forEach(co => {

    const value = (Math.random() * 3).toFixed(2); // replace later with marks

    coAttainment[co] = Number(value);

    coSheet.push([co, Number(value)]);

  });

  const wsCO = xlsx.utils.aoa_to_sheet(coSheet);
  xlsx.utils.book_append_sheet(workbook, wsCO, "CO_Attainment");



  /*
  --------------------------------
  SHEET 3 : CO PO ATTAINMENT
  --------------------------------
  */

  const copoSheet = [["CO", ...poList]];

  coList.forEach(co => {

    const row = [co];

    poList.forEach(po => {

      const weight = mappingMatrix[co][po] || 0;

      const val = weight * coAttainment[co];

      row.push(Number(val.toFixed(2)));

    });

    copoSheet.push(row);

  });

  const wsCOPO = xlsx.utils.aoa_to_sheet(copoSheet);
  xlsx.utils.book_append_sheet(workbook, wsCOPO, "CO_PO_Attainment");



  /*
  --------------------------------
  SHEET 4 : PO DIRECT ATTAINMENT
  --------------------------------
  */

  const poSum = {};
  const weightSum = {};

  poList.forEach(po => {

    poSum[po] = 0;
    weightSum[po] = 0;

  });

  coList.forEach(co => {

    poList.forEach(po => {

      const weight = mappingMatrix[co][po] || 0;

      poSum[po] += weight * coAttainment[co];
      weightSum[po] += weight;

    });

  });

  const poDirectSheet = [["PO", "Direct Attainment"]];

  const poDirect = {};

  poList.forEach(po => {

    const val =
      weightSum[po] === 0
        ? 0
        : poSum[po] / weightSum[po];

    poDirect[po] = val;

    poDirectSheet.push([po, Number(val.toFixed(2))]);

  });

  const wsPODirect = xlsx.utils.aoa_to_sheet(poDirectSheet);
  xlsx.utils.book_append_sheet(workbook, wsPODirect, "PO_Direct_Attainment");



  /*
  --------------------------------
  SHEET 5 : INDIRECT ATTAINMENT
  --------------------------------
  */

  const poIndirectSheet = [["PO", "Indirect Attainment"]];

  const indirectPO = {};

  poList.forEach(po => {

    const val = (Math.random() * 3).toFixed(2);

    indirectPO[po] = Number(val);

    poIndirectSheet.push([po, Number(val)]);

  });

  const wsIndirect = xlsx.utils.aoa_to_sheet(poIndirectSheet);
  xlsx.utils.book_append_sheet(workbook, wsIndirect, "PO_Indirect_Attainment");



  /*
  --------------------------------
  SHEET 6 : FINAL PO ATTAINMENT
  --------------------------------
  */

  const finalSheet = [["PO", "Direct(80%)", "Indirect(20%)", "Final"]];

  poList.forEach(po => {

    const direct = poDirect[po] || 0;
    const indirect = indirectPO[po] || 0;

    const final =
      (0.8 * direct) +
      (0.2 * indirect);

    finalSheet.push([
      po,
      Number(direct.toFixed(2)),
      Number(indirect.toFixed(2)),
      Number(final.toFixed(2))
    ]);

  });

  const wsFinal = xlsx.utils.aoa_to_sheet(finalSheet);
  xlsx.utils.book_append_sheet(workbook, wsFinal, "Final_PO_Attainment");



  /*
  --------------------------------
  SAVE FILE
  --------------------------------
  */

  xlsx.writeFile(workbook, "CO_PO_Report.xlsx");

}

module.exports = generateExcelReport;