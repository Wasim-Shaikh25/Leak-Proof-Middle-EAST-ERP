/* ----- quotation (Sales) ----- */
function prefQuoHtml(){const q=quoEdit,e=q&&enqById(q.enqId);if(!e||!perm().prices)return '';const P=prefHead(q);const rows=prefQuoRows(q,e);
  return `<section class="bksec prefsec" id="prefSec"><h2 class="tbl">Price reference <span class="pill Short">Internal – not on the customer's quotation</span></h2><p class="hint">Costing calculation sheet: where each quoted price comes from. Fill the new-supply lines here; repair spares are filled in each job's repair cost sheet and shown here for reference. Leak-Proof Pumps &amp; Seals ME quotations only.</p>
  ${prefTableHtml(rows,'data-sl',canWrite,'data-prefuse','Quoted unit price',P,'data-prefuseall')}
  ${perm().exports?'<div class="addbar"><button type="button" class="ghost" id="prefXlsx">Price reference (Excel)</button></div>':''}</section>`}
