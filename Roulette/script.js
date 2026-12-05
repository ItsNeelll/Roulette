(function(){
  var ROW=72, names=[], remaining=[], spinning=false, phase='setup';
  var $=function(id){return document.getElementById(id)};
  var nameIn=$('name'), chips=$('chips'), strip=$('strip');
  var KEY='secret-santa-v1';
  function save(){try{localStorage.setItem(KEY,JSON.stringify({names:names,remaining:remaining,phase:phase}))}catch(e){}}
  function load(){try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){return null}}

  function renderSetup(){
    chips.innerHTML='';
    names.forEach(function(n,i){
      var c=document.createElement('span'); c.className='chip';
      var t=document.createElement('span'); t.textContent=n;
      var b=document.createElement('button'); b.type='button'; b.textContent='×'; b.setAttribute('aria-label','Retirer '+n);
      b.onclick=function(){names.splice(i,1);renderSetup()};
      c.appendChild(t); c.appendChild(b); chips.appendChild(c);
    });
    $('count').textContent=names.length?names.length+' prénom'+(names.length>1?'s':''):'Aucun prénom pour l’instant.';
    $('validate').disabled=names.length<2;
    $('clear').classList.toggle('hide',!names.length);
    save();
    if(names.length===1)$('count').textContent+=' Il en faut au moins 2.';
  }
  function addNames(){
    nameIn.value.split(/[,;\n]/).forEach(function(raw){
      var n=raw.trim();
      if(n && !names.some(function(x){return x.toLowerCase()===n.toLowerCase()})) names.push(n);
    });
    nameIn.value=''; renderSetup(); nameIn.focus();
  }
  $('add').onclick=addNames;
  nameIn.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();addNames()}});

  function maskItem(){
    var d=document.createElement('div'); d.className='item';
    var m=document.createElement('span'); m.className='mask'; m.style.width=(110+Math.random()*110)+'px';
    d.appendChild(m); return d;
  }
  function resetWheel(){
    strip.style.transition='none'; strip.style.transform='translateY(0)'; strip.innerHTML='';
    for(var i=0;i<3;i++)strip.appendChild(maskItem());
  }
  function renderLeft(){
    $('status').textContent=remaining.length?'':'Tout le monde a pioché.';
  }
  function showDraw(keep){
    $('setup').classList.add('hide'); $('draw').classList.remove('hide');
    if(!keep)remaining=names.slice(); phase='draw'; resetWheel(); renderLeft(); save();
    $('status').textContent=''; $('spin').classList.remove('hide'); $('spin').disabled=false; $('spin').textContent='Piocher un prénom'; $('next').classList.add('hide');
  }
  $('validate').onclick=function(){showDraw(false)};
  $('clear').onclick=function(){names=[];remaining=[];renderSetup()};
  $('edit').onclick=function(){if(spinning)return;$('draw').classList.add('hide');$('setup').classList.remove('hide');phase='setup';renderSetup()};

  $('spin').onclick=function(){
    if(spinning||!remaining.length)return;
    spinning=true; $('spin').disabled=true; $('status').textContent='Tirage en cours…'; $('status').style.color='';
    var buf=new Uint32Array(1); crypto.getRandomValues(buf);
    var idx=buf[0]%remaining.length;
    var winner=remaining[idx];
    var total=45, fill=document.createDocumentFragment();
    strip.innerHTML='';
    for(var i=0;i<total;i++){
      var it=maskItem();
      if(i===1){it.dataset.win='1'}
      strip.appendChild(it);
    }
    strip.style.transition='none';
    strip.style.transform='translateY('+(-(total-3)*ROW)+'px)';
    void strip.offsetHeight;
    var dur=matchMedia('(prefers-reduced-motion:reduce)').matches?600:(4000+Math.random()*2500);
    strip.style.transition='transform '+dur+'ms cubic-bezier(.15,.6,.15,1)';
    strip.style.transform='translateY(0)';
    var done=false;
    function reveal(){
      if(done)return; done=true;
      var w=strip.querySelector('[data-win]');
      w.innerHTML=''; w.textContent=winner; w.classList.add('win');
      remaining.splice(idx,1); renderLeft(); save();
      $('status').textContent=remaining.length?'Voici le prénom pioché !':'Tous les prénoms ont été tirés !';
      $('status').style.color=remaining.length?'':'var(--ink)';
      spinning=false;
      if(remaining.length){$('next').classList.remove('hide');$('spin').classList.add('hide')}
      else{$('spin').classList.remove('hide');$('spin').disabled=false;$('spin').textContent='Recommencer le tirage';$('spin').onclick=function(){location.hash='';showDraw();$('spin').onclick=spinHandler}}
    }
    strip.addEventListener('transitionend',reveal,{once:true});
    setTimeout(reveal,dur+300);
  };
  var spinHandler=$('spin').onclick;

  $('next').onclick=function(){
    resetWheel(); $('status').textContent=''; $('next').classList.add('hide');
    $('spin').classList.remove('hide'); $('spin').disabled=false;
  };

  var d=load();
  if(d&&d.names&&d.names.length){
    names=d.names;
    if(d.phase==='draw'&&names.length>1){remaining=(d.remaining&&d.remaining.length)?d.remaining:names.slice();showDraw(true)}
    else renderSetup();
  }else renderSetup();
