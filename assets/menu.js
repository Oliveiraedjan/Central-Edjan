document.querySelectorAll('[data-menu]').forEach(menu=>{
  const head = menu.querySelector('[data-toggle]');
  const body = menu.querySelector('[data-body]');
  head.addEventListener('click', ()=>{
    const isOpen = menu.classList.contains('open');
    document.querySelectorAll('[data-menu]').forEach(m=>{
      m.classList.remove('open');
      m.querySelector('[data-body]').style.maxHeight = null;
    });
    if(!isOpen){
      menu.classList.add('open');
      body.style.maxHeight = body.scrollHeight + 'px';
    }
  });
});
