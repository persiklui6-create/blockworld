(()=>{'use strict';
const $=id=>document.getElementById(id);
const money=n=>Math.round(n).toLocaleString('ru-RU')+' ₽';
const letters=['А','В','Е','К','М','Н','О','Р','С','Т','У','Х'];
const rarities=[
 {id:'common',name:'Обычный',chance:45,color:'#a6b0bd',mult:1},
 {id:'uncommon',name:'Необычный',chance:28,color:'#68c995',mult:1.5},
 {id:'rare',name:'Редкий',chance:16,color:'#62a8ed',mult:3.2},
 {id:'epic',name:'Эпический',chance:7.5,color:'#b18af1',mult:8},
 {id:'legendary',name:'Легендарный',chance:2.8,color:'#e8b858',mult:25},
 {id:'mythic',name:'Мифический',chance:.7,color:'#f06f82',mult:100}
];
const specials=[
 {n:'А777АА',r:'777',rarity:'legendary',title:'Тройная семёрка',desc:'Три семёрки — классика красивых номеров.',value:777000},
 {n:'А001АА',r:'001',rarity:'epic',title:'Первый номер',desc:'Аккуратная единица и зеркальные буквы.',value:120000},
 {n:'А111АА',r:'111',rarity:'epic',title:'Три единицы',desc:'Чистая повторяющаяся комбинация.',value:145000},
 {n:'А888АА',r:'888',rarity:'legendary',title:'Три восьмёрки',desc:'Очень редкая и эффектная комбинация.',value:888000},
 {n:'А999АА',r:'999',rarity:'legendary',title:'Последний рубеж',desc:'Три девятки — номер коллекционного уровня.',value:999000},
 {n:'А007АА',r:'007',rarity:'rare',title:'Агент 007',desc:'Знаменитая комбинация для ценителей.',value:68000},
 {n:'А100АА',r:'100',rarity:'rare',title:'Сотня',desc:'Круглое число и одинаковые буквы.',value:52000},
 {n:'А555АА',r:'555',rarity:'epic',title:'Тройной повтор',desc:'Повтор цифр выглядит особенно чисто.',value:155000},
 {n:'А123АА',r:'123',rarity:'rare',title:'По порядку',desc:'Последовательность, которую легко запомнить.',value:42000},
 {n:'А000АА',r:'000',rarity:'mythic',title:'Абсолютный ноль',desc:'Практически невозможная комбинация.',value:2500000}
];
let state={balance:25000,owned:[],pending:null,spinning:false};
try{const saved=JSON.parse(localStorage.getItem('nomer_save_v1'));if(saved&&typeof saved.balance==='number'&&Array.isArray(saved.owned))state={...state,...saved,pending:null,spinning:false}}catch(e){}
function save(){localStorage.setItem('nomer_save_v1',JSON.stringify({balance:state.balance,owned:state.owned}))}
function toast(s){const t=$('toast');t.textContent=s;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2100)}
function drawPlate(root,num,region){root.querySelector('strong').textContent=num;root.querySelector('.plate-main span').textContent=region}
function weightedRarity(){let x=Math.random()*100;for(const r of rarities){x-=r.chance;if(x<=0)return r}return rarities[0]}
function randomNumber(rarity){
 const specialPool=specials.filter(s=>s.rarity===rarity.id);
 if(specialPool.length&&Math.random()<(rarity.id==='mythic'?.72:rarity.id==='legendary'?.5:.2)){const s=specialPool[Math.floor(Math.random()*specialPool.length)];return {...s,id:crypto.randomUUID?.()||String(Date.now()+Math.random()),rarityName:rarity.name}}
 let a=letters[Math.floor(Math.random()*letters.length)],b=letters[Math.floor(Math.random()*letters.length)],c=letters[Math.floor(Math.random()*letters.length)];
 let digits=String(Math.floor(Math.random()*1000)).padStart(3,'0'),region=['77','97','99','177','197','777','799','50','150','750','78','178'][Math.floor(Math.random()*12)];
 let sameLetters=a===b&&b===c,sameDigits=/^(\d)\1{2}$/.test(digits),mirror=digits[0]===digits[2],sequence=['123','234','345','456','567','678','789','321','432','543','654','765','876','987'].includes(digits),zero=digits==='000';
 let title='Стандартная комбинация',desc='Обычный номер без редких повторов.',base=1200;
 if(rarity.id==='uncommon'){title=sameLetters?'Одинаковые буквы':'Интересная комбинация';desc='Запоминается лучше стандартного номера.';base=2500}
 if(rarity.id==='rare'){title=sequence?'Числа по порядку':mirror?'Зеркальные цифры':'Красивый рисунок';desc='Удачное сочетание цифр и букв.';base=9000}
 if(rarity.id==='epic'){title=sameLetters?'Три одинаковые буквы':'Особенный номер';desc='Редкая комбинация с заметным рисунком.';base=26000}
 if(rarity.id==='legendary'){title='Коллекционный номер';desc='Очень редкое сочетание символов.';base=95000}
 if(rarity.id==='mythic'){title='Эксклюзив';desc='Фантастическая удача — номер почти не встречается.';base=400000}
 if(sameDigits){title='Тройной повтор';base*=4}if(sameLetters){base*=2.5}if(sequence){base*=2.2}
 let value=Math.round(base*rarity.mult*(.75+Math.random()*.5));
 return {id:crypto.randomUUID?.()||String(Date.now()+Math.random()),n:a+digits+b+c,r:region,rarity:rarity.id,rarityName:rarity.name,title,desc,value};
}
function generate(){const rar=weightedRarity();return randomNumber(rar)}
function update(){
 $('balance').textContent=money(state.balance);$('ownedCount').textContent=state.owned.length;
 const best=state.owned.reduce((m,x)=>Math.max(m,x.value),0);$('bestValue').textContent=best?money(best):'—';
 $('collectionTotal').textContent=state.owned.length+' '+(state.owned.length===1?'номер':state.owned.length<5?'номера':'номеров');
 $('collectionGrid').innerHTML='';
 if(!state.owned.length){$('collectionGrid').innerHTML='<div class="empty"><span>№</span><b>Здесь пока пусто</b><small>Выиграй первый номер в рулетке</small></div>';return}
 [...state.owned].sort((a,b)=>b.value-a.value).forEach(item=>{
 const el=document.createElement('div');el.className='item '+item.rarity+'-item';
 el.innerHTML='<div class="plate"><div class="flag"><i></i><i></i><i></i></div><div class="plate-main"><strong></strong><span></span></div><div class="plate-caption">RUS</div></div><div class="item-meta"><b></b><small></small><button>Продать за '+money(item.value)+'</button></div>';
 drawPlate(el,item.n,item.r);el.querySelector('.item-meta b').textContent=item.title;el.querySelector('.item-meta small').textContent=item.rarityName+' · '+money(item.value);
 el.querySelector('button').addEventListener('click',()=>{state.balance+=item.value;state.owned=state.owned.filter(x=>x.id!==item.id);save();update();toast('Продано за '+money(item.value))});$('collectionGrid').appendChild(el);
 });
}
function showResult(item){state.pending=item;drawPlate($('wonPlate'),item.n,item.r);$('wonRarity').textContent=item.rarityName.toUpperCase();$('wonRarity').style.color=rarities.find(x=>x.id===item.rarity).color;$('wonTitle').textContent=item.title;$('wonDescription').textContent=item.desc;$('wonPrice').textContent=money(item.value);$('result').classList.remove('hidden');$('result').scrollIntoView({behavior:'smooth',block:'nearest'})}
$('spinBtn').addEventListener('click',()=>{
 if(state.spinning)return;if(state.balance<1500){toast('Не хватает денег на крутку');return}
 state.balance-=1500;state.spinning=true;state.pending=null;$('result').classList.add('hidden');$('spinBtn').disabled=true;$('rollStatus').textContent='Рулетка набирает скорость…';update();
 const final=generate(),roulette=$('roulette');roulette.style.transition='none';roulette.style.transform='rotate(0deg)';void roulette.offsetWidth;roulette.style.transition='transform 4.1s cubic-bezier(.08,.72,.12,1)';roulette.style.transform='rotate('+(1440+Math.random()*720+Math.random()*360)+'deg)';
 let ticks=0;const ticker=setInterval(()=>{const fake=generate();drawPlate(roulette,fake.n,fake.r);ticks++},90);
 setTimeout(()=>{clearInterval(ticker);drawPlate(roulette,final.n,final.r);state.spinning=false;$('spinBtn').disabled=false;$('rollStatus').textContent='Есть результат!';save();update();showResult(final)},4200);
});
$('keepBtn').addEventListener('click',()=>{if(!state.pending)return;state.owned.push(state.pending);state.pending=null;save();update();$('result').classList.add('hidden');toast('Номер добавлен в коллекцию')});
$('sellBtn').addEventListener('click',()=>{if(!state.pending)return;state.balance+=state.pending.value;const v=state.pending.value;state.pending=null;save();update();$('result').classList.add('hidden');toast('Продано за '+money(v))});
update();drawPlate($('roulette'),'А000АА','77');
})();