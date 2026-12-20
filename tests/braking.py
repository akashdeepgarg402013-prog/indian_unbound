"""Test the same vehicle and approach speed on dry and wet asphalt."""
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

html = (Path(__file__).resolve().parents[1] / 'out' / 'India_Unbound.html').as_uri()

with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.environ.get('BROWSER_PATH'),
        args=['--enable-unsafe-swiftshader', '--disable-dev-shm-usage', '--no-sandbox'],
    )
    page = browser.new_page(viewport={'width': 720, 'height': 405})
    page.set_default_timeout(180000)
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.on('console', lambda m: errors.append(m.text[:200]) if m.type == 'error' else None)
    page.goto(html + '#studio')
    page.wait_for_function('window.ready === true')
    readings = page.evaluate("""() => {
        const {S, useRide, vehicles, step, keys, stopKeys} = G;
        const car = vehicles[1];
        useRide(car);
        const results = [];
        for (const weather of [1, 2]) {
            S.weather = weather;
            Object.assign(car, {x:4.78,z:16.93,yaw:0,speed:10,steer:0,lateral:0,pitch:0,roll:0});
            const start = car.z, condition = car.condition;
            keys.Space = true;
            let steps = 0;
            while(car.speed>0 && steps<360){step(1/120);steps++}
            if(car.condition!==condition || car.speed!==0 || !car.braking || Math.abs(car.x-4.78)>.005)
                throw Error("Trial invalid. Car did not stop in a straight line without impact.");
            results.push({time:steps/120,distance:start-car.z});
            stopKeys();
        }
        return results;
    }""")
    for w, result in zip(['Clear', 'Drizzle'], readings):
        print(f"{w} from 36 km/h   {result['distance']:.2f} m in {result['time']:.2f} s")
    assert 4.9 < readings[0]['distance'] < 5.8 < readings[1]['distance'] < 8.65
    assert readings[1]['time'] > readings[0]['time']
    cornering = page.evaluate("""() => {
        const { S, keys, step, stopKeys } = G;
        const readings = [], car = S.ride;
        for (const weather of [1, 2]) {
          S.weather = weather;
          Object.assign(car, {x:4.78,z:16.93,yaw:0,speed:12,steer:.19,lateral:0,pitch:0,roll:0});
          keys.KeyD = keys.Space = true;
          step(1/120);
          const side = car.speed * car.yaw * 120;
          const longitudinal = (12-car.speed) * 120;
          readings.push([side,longitudinal,Math.hypot(side,longitudinal)]);
          stopKeys();
        }
        return readings;
    }""")
    print('Dry and wet braking while turning, in m/s²', [[round(v,2) for v in trial] for trial in cornering])
    assert 0 < cornering[1][0] < cornering[0][0]
    assert 0 < cornering[1][1] < cornering[0][1]
    assert 5 < cornering[1][2] < 6.55 < cornering[0][2] < 9.81
    # Check the low-cost camera path and restore quality with the same vehicle.
    page.keyboard.press('Escape')
    page.locator('#buttons button').nth(3).click()
    for mode in ['Performance', 'Quality']:
        graphics = page.locator('#buttons button').nth(4)
        graphics.click()
        assert mode in graphics.inner_text()
        page.evaluate('check(0)')
        print(mode, 'buffer width', page.evaluate('G.renderer.domElement.width'))
    assert not errors, errors
    browser.close()
