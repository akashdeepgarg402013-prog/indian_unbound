"""Playwright checks for the offline build. Run after npm run build."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
html=(Path(__file__).resolve().parents[1]/'out'/'India_Unbound.html').as_uri()
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('BROWSER_PATH'), args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox'])
    page=browser.new_page(viewport={'width':1120,'height':700})
    errors=[]
    page.on("pageerror", lambda err:errors.append(str(err)))
    page.on("console",lambda m:print(m.text[:180],flush=True) if m.type=='error' else None)
    page.set_default_timeout(120000)
    page.goto(html+'#studio')
    page.wait_for_function('window.ready === true')
    def run(s):
        return page.evaluate('''()=> { const {S,keys,act,vehicles,traffic,step,advance,context,close,relocate,sites,visit,save,locals,stopKeys,useRide,modal}=G;
        function transparent(selector) {
            const elements=[...document.querySelectorAll(selector)]
            return elements.length>0 && elements.every(el=>{
                const css=getComputedStyle(el)
                return css.backgroundColor==='rgba(0, 0, 0, 0)' && css.backgroundImage==='none'
            })
        }
        function choose(j){document.querySelectorAll('#buttons button')[j].click()}
        function open(j){visit(sites[j]);act()}
        function speak(p){act(); if(modal()==="shop")[...document.querySelectorAll("#buttons button")].find(b=>b.textContent.startsWith("Talk to "+p.name))?.click()}
        function go(k,t){keys[k]=true;advance(t);stopKeys()}
        '''+s+'}')
    def expect(label, s):
        result=run(s)
        print(label, result,flush=True)
        assert result is True,label
    expect('World and residents','return S.money===25000 && sites.length===8 && vehicles.length===7 && traffic.length===19 && locals.length===19')
    expect('Drizzle and umbrellas','S.weather=2;advance(.012);let count=locals.filter(p=>p.model.umbrella.visible&&!p.site).length;let indoors=locals.some(p=>p.site&&p.model.umbrella.visible);S.weather=0;advance(.012);return count>0&&!indoors&&locals.every(p=>!p.model.umbrella.visible)')
    expect('Move to bike and get on','go("KeyW",1.37); if(context()?.type!=="vehicle")return [S.x,S.z];act();return S.ride?.bike===true')
    expect('Bike accelerates and consumes fuel','go("KeyW",1.85);return S.ride.speed>10&&S.ride.fuel<100&&S.z<11')
    expect('Reject unsafe exit','act();return !!S.ride')
    expect('Brake and dismount','go("Space",1.7);act();return !S.ride')
    expect('Steering and braking','let v=vehicles[1];relocate(v.x-1.45,v.z);act();keys.KeyD=true;go("KeyW",.6);let turn=v.yaw;go("Space",1);useRide();return turn>0 && !S.ride')
    expect('Doorways accessible on foot','for(let s of sites){let a=Math.sign(s.x);relocate(9.32*a,s.z,a*Math.PI/2);go("KeyW",1.27);if(context()?.s?.id!==s.id||context().type!=="shop")return [s.name,S.x,S.z,context()?.type]}return true')
    expect('Closed walls block player','relocate(-9,20.9,-Math.PI/2);go("KeyW",2);return S.x>-11')
    expect('Haircut','open(1); choose(1);return S.cut===1 && S.money===24880')
    expect('Workout','open(3);choose(0);advance(5.1);return S.fitness===18 && S.money===24800')
    expect('Gaming cafe','open(4);choose(0);let ok=modal()==="arcade" && !!document.getElementById("arcade");close();return ok&&S.money===24720')
    expect('Clothes','open(6);choose(2);return S.shirt===2 && S.wardrobe.includes(2) && S.money===23970')
    expect('Groceries','open(5);choose(1);return S.groceries===5 && S.money===23730')
    expect('Kitchen','open(0);choose(2);return S.groceries===4 && S.food===100')
    expect('Sleep','open(0);choose(0);return S.minutes===420&&S.energy===100&&S.day===2')
    expect('Dhaba','open(2);choose(0);return S.money===23715 && S.food===92')
    expect('Delivery payment','open(5);choose(0);let pay=S.job.pay;relocate(S.job.x,S.job.z);act();return S.rides===1 && S.money===23715+pay && !S.job')
    expect('Garage','S.lastCar=1;vehicles[1].condition=93;open(7);choose(1);return vehicles[1].condition===100 && S.money===24095')
    expect('Neighbour memory','let p=locals[0];relocate(p.x,p.z+.9);speak(p);if(modal()!=="talk")return [p.x,p.z,context()?.type];choose(2);close();speak(p);close();return S.memory[p.name].count===2 && S.memory[p.name].friend>15')
    expect('No negative balance','let m=S.money;S.money=7;open(2);choose(0);let ok=S.money===7;S.money=m;return ok')
    expect('Shop and product options are transparent', 'open(1);let ok=transparent("#menu,.card,.actions button");close();return ok')
    expect('Hints clear on their own', 'G.hud();S.time+=7;G.hud();return document.querySelector("#tip").classList.contains("quiet")&&document.querySelector("#place").classList.contains("quiet")')
    page.keyboard.press("Escape")
    expect('Transparent pause menu','return modal()==="pause" && transparent("#menu,.card,.actions button,.close")')
    for key in ["ArrowDown","ArrowDown","ArrowDown","Enter"]:
        page.keyboard.press(key)
    expect('Settings keyboard navigation', 'return modal()==="settings"&&transparent(".card,.actions button")')
    expect('Optional contrast', 'choose(1);return document.body.classList.contains("contrast")&&!transparent(".card")')
    expect('Transparent again', 'choose(1);return transparent(".card,.actions button")')
    expect('Weather selector', 'choose(0);if(S.weather!==1)return false;choose(0);return S.weather===2')
    expect('Minimal interface', 'choose(2);choose(3);close();G.hud();return getComputedStyle(document.getElementById("wallet")).display==="none"')
    expect('Save','return save()')
    page.reload();page.wait_for_function('window.ready === true')
    expect('Persistence','return S.money===24080 && S.shirt===2 && S.cut===1 && S.memory.Arjun.count===2 && S.fitness===18 && S.rides===1')
    expect('Menu and weather persistence','return document.body.classList.contains("minimal") && !document.body.classList.contains("contrast") && S.weather===2')
    page.keyboard.press('m')
    expect('District map','return modal()==="map"&&!!document.getElementById("district")')
    page.keyboard.press('Escape')
    expect('Map closes','return !modal()')
    expect('No background on HUD controls','G.hud();return transparent("#hud,#pause button,#hint,#tip,#wallet,#touch button,#pad,#nub")')
    page.set_viewport_size({'width':390,'height':844})
    page.keyboard.press('Escape')
    expect('Phone menu fits in portrait','let c=document.querySelector(".card");return c.scrollWidth===c.clientWidth&&c.clientHeight===c.scrollHeight')
    page.set_viewport_size({'width':640,'height':360})
    expect('Phone settings stay reachable in landscape','choose(3);let c=document.querySelector(".card");c.scrollTop=c.scrollHeight;let ok=c.clientWidth===c.scrollWidth&&document.querySelector("#buttons button:last-child").getBoundingClientRect().bottom<=innerHeight;close();return ok')
    # Send one auto down a straight approach, wait at the red, then advance into the green interval.
    expect('Signal stop and restart','''let v=traffic[0];v.along=52;v.speed=6;S.time=.2;advance(0);advance(4.4);
    let before=v.x, red=v.speed<.1 && Math.abs(-v.x-9.95-v.length-v.r)<.18;
    S.time=14.2;advance(1.4);
    if(!red||v.x<before+1.8)return [before,v.x,v.speed];return true''')
    expect('Parked cars have empty cabins','relocate(-3.32,25.65);check(.02);return vehicles.every(v=>!v.driver||!v.driver.visible)')
    expect('Driver and brake lamps','useRide(vehicles[1]);keys.Space=true;check(.07);stopKeys();return S.ride.driver.visible&&S.ride.stopLamps.visible')
    expect('Brake release','check(.04);return !S.ride.stopLamps.visible')
    expect('Stable driving and pedestrian poses','return [...locals.map(p=>p.model.root),...traffic.map(v=>v.body),S.hero.root].every(root=>{let ok=true;root.traverse(m=>{if(!m.matrixWorld.elements.every(Number.isFinite)) ok=false});return ok})')
    assert not errors,errors
    print('All checks passed.')
    browser.close()
