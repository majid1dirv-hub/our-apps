self.addEventListener('push',function(e){
  var d={title:'OurApps',body:'',url:'https://our-apps.pages.dev/'};
  try{d=Object.assign(d,e.data.json());}catch(err){}
  e.waitUntil(self.registration.showNotification(d.title,{
    body:d.body,
    icon:'https://our-apps.pages.dev/icon-512.png',
    badge:'https://our-apps.pages.dev/icon-512.png',
    data:{url:d.url}
  }));
});
self.addEventListener('notificationclick',function(e){
  e.notification.close();
  var url=(e.notification.data&&e.notification.data.url)||'https://our-apps.pages.dev/';
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(function(list){
    for(var i=0;i<list.length;i++){if(list[i].url.indexOf('our-apps.pages.dev')>-1){list[i].focus();list[i].navigate(url);return;}}
    return clients.openWindow(url);
  }));
});
