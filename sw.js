function safeUrl(raw){
  try{
    var u=new URL(raw||'/',self.location.origin);
    if(u.origin!==self.location.origin)return self.location.origin+'/';
    return u.href;
  }catch(err){return self.location.origin+'/';}
}
self.addEventListener('push',function(e){
  var d={title:'OurApps',body:'',url:'https://our-apps.pages.dev/'};
  try{d=Object.assign(d,e.data.json());}catch(err){}
  e.waitUntil(self.registration.showNotification(d.title,{
    body:d.body,
    icon:'https://our-apps.pages.dev/icon-512.png',
    badge:'https://our-apps.pages.dev/icon-512.png',
    data:{url:safeUrl(d.url)}
  }));
});
self.addEventListener('notificationclick',function(e){
  e.notification.close();
  var url=safeUrl(e.notification.data&&e.notification.data.url);
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(function(list){
    for(var i=0;i<list.length;i++){
      try{
        if(new URL(list[i].url).origin===self.location.origin){list[i].focus();list[i].navigate(url);return;}
      }catch(err){}
    }
    return clients.openWindow(url);
  }));
});
