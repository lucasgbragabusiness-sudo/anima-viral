(function(){
  var sel='.hero__copy,.buy,.networks__item,.manifesto__aside,.perks li,.shots__text,.modules__intro,.modules__list li,.fit__col,.author__photo,.author__text,.offer__box,.extra,.faq details,.final__box';
  var els=[].slice.call(document.querySelectorAll(sel));
  if(!('IntersectionObserver' in window))return;
  els.forEach(function(el,i){el.classList.add('anim');el.style.transitionDelay=((i%4)*90)+'ms';});
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.12});
  els.forEach(function(el){io.observe(el);});
})();
(function(){
  var modal=document.querySelector('.js-vmodal'),frame=document.querySelector('.js-vframe');
  if(!modal)return;
  function open(el){
    var id=el.getAttribute('data-yt'),src=el.getAttribute('data-mp4');
    if(src){frame.innerHTML='<video src="'+src+'" controls autoplay playsinline></video>';}
    else{frame.innerHTML='<iframe src="https://www.youtube.com/embed/'+encodeURIComponent(id)+'?autoplay=1&rel=0&playsinline=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';}
    modal.hidden=false;document.body.style.overflow='hidden';
  }
  function close(){modal.hidden=true;frame.innerHTML='';document.body.style.overflow='';}
  [].forEach.call(document.querySelectorAll('.js-play'),function(el){
    el.addEventListener('click',function(){open(el);});
    el.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();open(el);}});
  });
  modal.addEventListener('click',function(e){if(e.target===modal||e.target.closest('.js-vclose'))close();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!modal.hidden)close();});
})();
