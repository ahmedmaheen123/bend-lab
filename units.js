(function(){
 const MM_PER_INCH=25.4;
 const fmt=(mm,digits=4)=>(mm/MM_PER_INCH).toFixed(digits);
 function set(el,mm){el.value=String(Number(fmt(mm,5)));el.dataset.sourceMm=String(mm);el.dataset.shownIn=el.value;}
 function get(el){if(el.value==='')return NaN;if(el.value===el.dataset.shownIn)return Number(el.dataset.sourceMm);let mm=Number(el.value)*MM_PER_INCH;for(const key of ['minMm','maxMm'])if(el.dataset[key]!==undefined&&Math.abs(mm-Number(el.dataset[key]))<.000128)mm=Number(el.dataset[key]);return mm;}
 function limits(el,min,max){el.dataset.minMm=String(min);el.dataset.maxMm=String(max);el.min=String(Math.floor(min/MM_PER_INCH*1e5)/1e5);el.max=String(Math.ceil(max/MM_PER_INCH*1e5)/1e5);el.step='any';}
 globalThis.BendUnits={fmt,set,get,limits,MM_PER_INCH};
})();
