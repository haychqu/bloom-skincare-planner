/* Glow Up Clinic: game data (clients, tools, products, upgrades, levels) */
window.GUC = window.GUC || {};
(function (G) {
  'use strict';

  /* face regions in the 360 x 440 portrait space */
  G.REG = {
    forehead: { x: 180, y: 142, rx: 70, ry: 28, name: 'Forehead' },
    eyeL: { x: 136, y: 231, rx: 24, ry: 10, name: 'Under-eye (left)' },
    eyeR: { x: 224, y: 231, rx: 24, ry: 10, name: 'Under-eye (right)' },
    nose: { x: 180, y: 243, rx: 17, ry: 32, name: 'Nose' },
    cheekL: { x: 117, y: 272, rx: 34, ry: 32, name: 'Left cheek' },
    cheekR: { x: 243, y: 272, rx: 34, ry: 32, name: 'Right cheek' },
    chin: { x: 180, y: 330, rx: 36, ry: 17, name: 'Chin' }
  };
  G.REG_KEYS = Object.keys(G.REG);

  G.CONC = {
    acne: { name: 'Blemishes', desc: 'Red, raised spots that look sore.', tip: 'Patch each spot and keep the skin calm.' },
    blackheads: { name: 'Blackheads', desc: 'Tiny dark dots in the pores, mostly on the nose and chin.', tip: 'Cleanse first, then glide the pore wand gently.' },
    oil: { name: 'Excess oil', desc: 'A shiny surface, strongest across the T-zone.', tip: 'A gel cleanser and niacinamide help balance shine.' },
    dryness: { name: 'Dry patches', desc: 'Rough, flaky patches that feel tight.', tip: 'Very light exfoliation, then a rich cream.' },
    dullness: { name: 'Dullness', desc: 'Skin looks flat and tired, without glow.', tip: 'Hydrating mist and a brightening serum help.' },
    dehydration: { name: 'Dehydration', desc: 'Skin lacks bounce and looks thirsty.', tip: 'Layer hydration: mist, hyaluronic serum, moisturiser.' },
    redness: { name: 'Visible redness', desc: 'Flushed, pink-red areas on the cheeks and nose.', tip: 'Cool and calm. Skip strong exfoliation.' },
    irritation: { name: 'Irritation', desc: 'Small, sore-looking patches that need soothing.', tip: 'Calming serum and the cooling wand.' },
    texture: { name: 'Uneven texture', desc: 'Small bumps across the surface.', tip: 'One or two gentle exfoliation passes.' },
    pores: { name: 'Enlarged-looking pores', desc: 'Visible pores on the nose and cheeks.', tip: 'Pore wand plus niacinamide.' },
    congestion: { name: 'Congestion', desc: 'Clogged-looking, bumpy areas.', tip: 'Thorough cleanse, pore wand, clay mask.' },
    lines: { name: 'Fine lines', desc: 'Soft lines around the eyes and forehead.', tip: 'Plump with hydration and a peptide serum.' },
    uneven: { name: 'Uneven tone', desc: 'Patches that look darker than the rest.', tip: 'Brightening serum and daily sunscreen.' }
  };
  G.CONC_KEYS = Object.keys(G.CONC);

  G.TYPES = ['normal', 'dry', 'oily', 'combination', 'sensitive', 'mature'];
  G.TYPE_INFO = {
    normal: 'Balanced, with few concerns.',
    dry: 'Feels tight, with flaky patches.',
    oily: 'Shiny all over, with visible pores.',
    combination: 'Oily T-zone, normal or dry cheeks.',
    sensitive: 'Reacts easily, with redness.',
    mature: 'Fine lines and less bounce.'
  };

  /* clients: adults only, fictional */
  G.CLIENTS = [
    { id: 'amelia', name: 'Amelia', age: 27, type: 'combination', lv: 1, concerns: ['acne', 'blackheads', 'oil'],
      persona: 'Upbeat barista, always on the go.', story: 'Long shifts beside a hot espresso machine leave her T-zone shiny and congested.',
      goal: 'Clearer, balanced-looking skin',
      hello: 'Hi! My T-zone is shiny by lunchtime and I keep getting little breakouts.',
      look: { skin: '#eec3a0', shade: '#cf9a74', blush: '#e8988e', lip: '#c86f6c', hair: '#8b3a1c', hair2: '#5e2310', style: 'long', iris: '#5d7a3c', brow: '#6a2e17', freckles: 0, fw: 1, jaw: 1, band: '#f6cfc9', gown: '#f7efe6' } },
    { id: 'sophia', name: 'Sophia', age: 34, type: 'dry', lv: 1, concerns: ['dryness', 'dullness', 'dehydration'],
      persona: 'Calm architect who loves winter walks.', story: 'Cold air and long hours under office heating have left her skin tight and flat.',
      goal: 'Hydrated, radiant-looking skin',
      hello: 'My skin feels tight all day, and it has looked a bit tired lately.',
      look: { skin: '#d8a378', shade: '#b07a52', blush: '#d98a74', lip: '#b8645a', hair: '#2b1a12', hair2: '#160d08', style: 'bun', iris: '#4a2f1e', brow: '#24150e', freckles: 0, fw: 0.97, jaw: 1.05, band: '#dfe8da', gown: '#f7efe6' } },
    { id: 'maya', name: 'Maya', age: 29, type: 'sensitive', lv: 1, concerns: ['redness', 'irritation', 'texture'],
      persona: 'Gentle florist with a soft voice.', story: 'New products often sting, and her cheeks flush easily in warm rooms.',
      goal: 'Calm and soothe the skin',
      hello: 'My skin reacts to almost everything. Please be gentle with me!',
      look: { skin: '#f6d8c6', shade: '#dcae96', blush: '#eea6a0', lip: '#d27f83', hair: '#e2bf78', hair2: '#b99147', style: 'bob', iris: '#4c7aa3', brow: '#a57d45', freckles: 1, fw: 0.96, jaw: 0.95, band: '#f6cfc9', gown: '#f7efe6' } },
    { id: 'zara', name: 'Zara', age: 31, type: 'oily', lv: 2, concerns: ['pores', 'oil', 'congestion'],
      persona: 'Dance teacher with endless energy.', story: 'Hot studios and long classes leave her skin glossy and congested.',
      goal: 'Balanced, smoother-looking skin',
      hello: 'After class my skin is so shiny, and my pores look huge.',
      look: { skin: '#6e4430', shade: '#4d2c1d', blush: '#8e4b3c', lip: '#6a3530', hair: '#1a1210', hair2: '#0c0807', style: 'curly', iris: '#2e1a10', brow: '#120b08', freckles: 0, fw: 1.03, jaw: 1, band: '#e8d4b8', gown: '#f7efe6' } },
    { id: 'olivia', name: 'Olivia', age: 58, type: 'mature', lv: 3, concerns: ['lines', 'dryness', 'uneven'],
      persona: 'Retired teacher and keen gardener.', story: 'Years of gardening in the sun have left her tone uneven and her skin drier.',
      goal: 'Improve hydration and skin appearance',
      hello: 'I would love my skin to look a little fresher and more even.',
      look: { skin: '#e8bf9c', shade: '#c39373', blush: '#d99484', lip: '#b56c68', hair: '#dcd8d2', hair2: '#aaa59d', style: 'pixie', iris: '#5a6f86', brow: '#9a938a', freckles: 0, fw: 1, jaw: 1.08, age: 1, band: '#f6cfc9', gown: '#f7efe6' } },
    { id: 'priya', name: 'Priya', age: 26, type: 'normal', lv: 3, concerns: ['dullness', 'uneven', 'dehydration'],
      persona: 'Night-shift nurse who loves podcasts.', story: 'Irregular sleep has made her skin look tired and her tone patchy.',
      goal: 'Bright, even-looking skin',
      hello: 'Night shifts are catching up with my skin. It looks so tired.',
      look: { skin: '#a8714e', shade: '#83532f', blush: '#b8705c', lip: '#8f4c44', hair: '#1c120d', hair2: '#0e0906', style: 'braid', iris: '#3a2416', brow: '#1a100b', freckles: 0, fw: 0.98, jaw: 0.98, band: '#dfe8da', gown: '#f7efe6' } },
    { id: 'kai', name: 'Kai', age: 24, type: 'oily', lv: 4, concerns: ['acne', 'oil', 'texture'],
      persona: 'Student and weekend footballer.', story: 'Sweaty training sessions and a busy term have brought on breakouts.',
      goal: 'Clearer, calmer-looking skin',
      hello: 'Exams and football are not great for my skin, honestly.',
      look: { skin: '#cf9466', shade: '#a86d45', blush: '#c77f66', lip: '#a65e52', hair: '#231711', hair2: '#120b08', style: 'short', iris: '#3b2a1c', brow: '#1d120c', freckles: 0, fw: 1.04, jaw: 1.12, band: '#e8d4b8', gown: '#f7efe6' } },
    { id: 'hana', name: 'Hana', age: 38, type: 'sensitive', lv: 4, concerns: ['redness', 'dryness', 'dehydration'],
      persona: 'Violinist who travels for concerts.', story: 'Flights and dry hotel air leave her skin red and thirsty.',
      goal: 'Comfortable, hydrated-looking skin',
      hello: 'Travelling always leaves my skin red and dry.',
      look: { skin: '#f1d0b2', shade: '#d3aa88', blush: '#e9a596', lip: '#c9787a', hair: '#15110f', hair2: '#060504', style: 'bob', iris: '#2c1d14', brow: '#15100c', freckles: 0, fw: 0.97, jaw: 0.96, band: '#f6cfc9', gown: '#f7efe6' } },
    { id: 'nia', name: 'Nia', age: 42, type: 'combination', lv: 5, concerns: ['uneven', 'blackheads', 'dehydration'],
      persona: 'Chef who runs a busy kitchen.', story: 'Steam and heat leave her T-zone congested while her cheeks feel dry.',
      goal: 'Even, balanced-looking skin',
      hello: 'The kitchen heat does a number on my skin.',
      look: { skin: '#523326', shade: '#36201a', blush: '#743c30', lip: '#5a2b28', hair: '#120c0a', hair2: '#050303', style: 'braids', iris: '#25150e', brow: '#0c0706', freckles: 0, fw: 1, jaw: 1.02, band: '#dfe8da', gown: '#f7efe6' } }
  ];

  /* tools: phase sets the natural order (1 cleanse, 2 exfoliate, 3 treat, 4 serum, 5 moisturise, 6 protect) */
  G.TOOLS = [
    { id: 'scan', name: 'Skin Scanner', short: 'Scanner', phase: 0, kind: 'scan', helps: [], lv: 1, cost: 0, tip: 'Runs a full skin analysis and maps concerns.' },
    { id: 'cleanse', name: 'Cleansing Brush', short: 'Cleanse', phase: 1, kind: 'brush', cat: 'cleanser', r: 34, helps: [], essential: 1, lv: 1, cost: 0, tip: 'Pick a cleanser, then move in small circles over every area.' },
    { id: 'pimple', name: 'Blemish Patch Tool', short: 'Blemish', phase: 3, kind: 'tap', helps: ['acne'], lv: 1, cost: 0, tip: 'Tap each blemish to place a soothing patch.' },
    { id: 'blackhead', name: 'Pore Wand', short: 'Pore wand', phase: 3, kind: 'brush', r: 22, helps: ['blackheads', 'pores', 'congestion'], lv: 1, cost: 0, tip: 'Glide slowly over the nose and chin.' },
    { id: 'exfol', name: 'Exfoliation Pad', short: 'Exfoliate', phase: 2, kind: 'brush', cat: 'exfoliant', r: 30, helps: ['dryness', 'texture', 'dullness', 'uneven'], lv: 1, cost: 0, tip: 'One or two gentle passes per area. Less is more.' },
    { id: 'hydra', name: 'Hydration Infuser', short: 'Hydrate', phase: 3, kind: 'hold', cat: 'toner', r: 48, helps: [], essential: 1, lv: 1, cost: 0, tip: 'Press and hold to mist hydration onto the skin.' },
    { id: 'serum', name: 'Serum Dropper', short: 'Serum', phase: 4, kind: 'brush', cat: 'serum', r: 38, helps: [], lv: 1, cost: 0, tip: 'Pick a serum, then smooth it over the areas that need it.' },
    { id: 'moist', name: 'Moisturiser Spatula', short: 'Moisturise', phase: 5, kind: 'brush', cat: 'moisturiser', r: 40, helps: [], essential: 1, lv: 1, cost: 0, tip: 'Spread moisturiser over every area.' },
    { id: 'spf', name: 'Sunscreen Applicator', short: 'SPF', phase: 6, kind: 'brush', cat: 'sunscreen', r: 42, helps: [], essential: 1, lv: 1, cost: 0, tip: 'Finish with an even layer over the whole face.' },
    { id: 'cool', name: 'Cooling Wand', short: 'Cool', phase: 3, kind: 'brush', r: 32, helps: ['redness', 'irritation'], lv: 2, cost: 80, tip: 'Glide over warm, red areas to calm them.' },
    { id: 'mask', name: 'Facial Mask', short: 'Mask', phase: 3, kind: 'mask', cat: 'mask', helps: [], lv: 2, cost: 120, tip: 'Pick a mask, apply it, then remove it when the timer ends.' },
    { id: 'led', name: 'LED Light Mask', short: 'LED', phase: 3, kind: 'led', helps: [], lv: 3, cost: 180, tip: 'Choose blue, red or green light, then start the session.' }
  ];
  G.LED = {
    blue: { name: 'Blue', color: '#5aa9ff', helps: ['acne', 'oil'], purpose: 'Used in clinics for blemish-prone, oily-looking skin.' },
    red: { name: 'Red', color: '#ff5a6e', helps: ['lines', 'dullness'], purpose: 'Used for a fresher, smoother-looking complexion.' },
    green: { name: 'Green', color: '#6fdc8c', helps: ['redness', 'uneven', 'irritation'], purpose: 'Used to calm redness and even-looking tone.' }
  };

  /* products: types = skin types it suits ('all' = everyone) */
  G.PRODUCTS = [
    { id: 'gelcl', cat: 'cleanser', name: 'Gentle Gel Cleanser', purpose: 'Lifts away oil and the day without stripping.', types: ['oily', 'combination', 'normal', 'sensitive'], price: 0, lv: 1, color: '#cfe6d8', own: 1, fx: { oil: 0.3 } },
    { id: 'creamcl', cat: 'cleanser', name: 'Cream Milk Cleanser', purpose: 'Cleanses while keeping skin soft and comfortable.', types: ['dry', 'mature', 'sensitive', 'normal'], price: 0, lv: 1, color: '#f6e3d4', own: 1, fx: { oil: 0.1 } },
    { id: 'foamcl', cat: 'cleanser', name: 'Purifying Foam Cleanser', purpose: 'A deeper cleanse for oily, congested skin.', types: ['oily'], price: 60, lv: 2, color: '#d7e9f5', fx: { oil: 0.45, harsh: 1 } },
    { id: 'balmcl', cat: 'cleanser', name: 'Cleansing Balm', purpose: 'Melts away makeup and sunscreen gently.', types: ['dry', 'mature', 'normal', 'combination'], price: 80, lv: 3, color: '#f3d9a8', fx: { oil: 0.15, grime: 1.3 } },
    { id: 'rose', cat: 'toner', name: 'Rose Water Mist', purpose: 'A soft, calming mist for thirsty skin.', types: ['dry', 'sensitive', 'mature', 'normal'], price: 0, lv: 1, color: '#f7cfd6', own: 1, fx: { calm: 1 } },
    { id: 'balance', cat: 'toner', name: 'Balancing Toner Mist', purpose: 'Refreshes and helps balance oily-looking areas.', types: ['oily', 'combination', 'normal'], price: 0, lv: 1, color: '#d9ead3', own: 1, fx: { oil: 1 } },
    { id: 'essence', cat: 'toner', name: 'Hydrating Essence', purpose: 'A rich layer of hydration for every skin type.', types: ['all'], price: 90, lv: 2, color: '#e3e0f6', fx: { hydro: 1.5 } },
    { id: 'enzyme', cat: 'exfoliant', name: 'Gentle Enzyme Polish', purpose: 'Softly smooths texture with very little friction.', types: ['all'], price: 0, lv: 1, color: '#f2e7c9', own: 1, gentle: 1 },
    { id: 'lactic', cat: 'exfoliant', name: 'Lactic Acid Gel', purpose: 'Smooths dry, flaky patches and dullness.', types: ['dry', 'mature', 'normal', 'combination'], price: 70, lv: 2, color: '#f5ead9' },
    { id: 'bha', cat: 'exfoliant', name: 'Salicylic Acid Gel', purpose: 'Helps clear-looking pores on oily skin.', types: ['oily', 'combination'], price: 80, lv: 2, color: '#dbeef0', fx: { pores: 1 } },
    { id: 'ha', cat: 'serum', name: 'Hyaluronic Acid Serum', purpose: 'Draws in hydration for plumper-looking skin.', types: ['all'], price: 0, lv: 1, color: '#d6e8f7', own: 1, helps: ['dehydration', 'dryness', 'dullness'] },
    { id: 'nia', cat: 'serum', name: 'Niacinamide Serum', purpose: 'Helps balance shine and the look of pores.', types: ['oily', 'combination', 'normal'], price: 0, lv: 1, color: '#efe6d6', own: 1, helps: ['oil', 'pores', 'blackheads', 'uneven', 'congestion', 'acne'] },
    { id: 'cica', cat: 'serum', name: 'Centella Calming Serum', purpose: 'Soothes red, irritated-looking areas.', types: ['all'], price: 0, lv: 1, color: '#d8ead2', own: 1, helps: ['redness', 'irritation'] },
    { id: 'vitc', cat: 'serum', name: 'Vitamin C Serum', purpose: 'Brightens dull, uneven-looking skin.', types: ['normal', 'dry', 'combination', 'oily', 'mature'], price: 90, lv: 2, color: '#fbd9a0', helps: ['dullness', 'uneven'] },
    { id: 'peptide', cat: 'serum', name: 'Peptide Serum', purpose: 'Smooths and plumps the look of fine lines.', types: ['mature', 'dry', 'normal'], price: 110, lv: 3, color: '#ead9ef', helps: ['lines', 'dehydration'] },
    { id: 'gelcream', cat: 'moisturiser', name: 'Light Gel Cream', purpose: 'Weightless hydration that won’t feel greasy.', types: ['oily', 'combination', 'normal', 'sensitive'], price: 0, lv: 1, color: '#dcefe8', own: 1 },
    { id: 'richcream', cat: 'moisturiser', name: 'Rich Repair Cream', purpose: 'Deep comfort for dry and mature skin.', types: ['dry', 'mature'], price: 0, lv: 1, color: '#f5e6d3', own: 1, fx: { rich: 1 } },
    { id: 'balm', cat: 'moisturiser', name: 'Barrier Balm', purpose: 'Cocoons sensitive, reactive skin.', types: ['sensitive', 'dry'], price: 70, lv: 2, color: '#f0e1e6', fx: { calm: 1, rich: 1 } },
    { id: 'clay', cat: 'mask', name: 'Purifying Clay Mask', purpose: 'Absorbs excess oil and clears congested areas.', types: ['oily', 'combination'], price: 50, lv: 2, color: '#a9b99a', helps: ['oil', 'blackheads', 'pores', 'congestion'] },
    { id: 'sheet', cat: 'mask', name: 'Hydrating Sheet Mask', purpose: 'An instant drink of hydration and glow.', types: ['all'], price: 50, lv: 2, color: '#eef3f8', helps: ['dehydration', 'dullness', 'dryness', 'lines'] },
    { id: 'gelmask', cat: 'mask', name: 'Soothing Gel Mask', purpose: 'Cools and calms redness.', types: ['all'], price: 60, lv: 2, color: '#cfe7f3', helps: ['redness', 'irritation'] },
    { id: 'mineral', cat: 'sunscreen', name: 'Mineral SPF 50', purpose: 'Gentle protection for every skin type.', types: ['all'], price: 0, lv: 1, color: '#fbf3e4', own: 1 },
    { id: 'fluid', cat: 'sunscreen', name: 'Ultralight SPF 50 Fluid', purpose: 'Invisible, matte-feel protection.', types: ['oily', 'combination', 'normal'], price: 60, lv: 2, color: '#e6f1f7' },
    { id: 'dewy', cat: 'sunscreen', name: 'Moisturising SPF 50', purpose: 'Protection with a dewy finish for dry skin.', types: ['dry', 'mature', 'normal'], price: 60, lv: 2, color: '#fde9d7' }
  ];
  G.CAT_NAME = { cleanser: 'Cleansers', toner: 'Toners and mists', exfoliant: 'Exfoliants', serum: 'Serums', moisturiser: 'Moisturisers', mask: 'Face masks', sunscreen: 'Sunscreens' };
  G.CAT_ONE = { cleanser: 'cleanser', toner: 'mist', exfoliant: 'exfoliant', serum: 'serum', moisturiser: 'moisturiser', mask: 'mask', sunscreen: 'sunscreen' };

  G.LEVELS = [
    { xp: 0, title: 'Beginner Esthetician' },
    { xp: 150, title: 'Junior Esthetician' },
    { xp: 420, title: 'Skin Therapist' },
    { xp: 850, title: 'Skincare Specialist' },
    { xp: 1450, title: 'Senior Specialist' },
    { xp: 2300, title: 'Clinic Owner' }
  ];

  G.ROOMS = [
    { id: 'blush', name: 'Blush Suite', desc: 'Soft pink walls and warm ivory light.', price: 0, lv: 1 },
    { id: 'sage', name: 'Sage Garden Room', desc: 'Calm green walls with garden views.', price: 150, lv: 2 },
    { id: 'gold', name: 'Golden Spa Room', desc: 'Warm beige stone with gold details.', price: 300, lv: 4 }
  ];
  G.DECOR = [
    { id: 'monstera', name: 'Monstera Plant', desc: 'A leafy friend for the reception.', price: 60, lv: 1 },
    { id: 'mirror', name: 'Gold Arch Mirror', desc: 'An elegant arched mirror.', price: 120, lv: 2 },
    { id: 'orchid', name: 'White Orchid', desc: 'Fresh blooms for the desk.', price: 90, lv: 2 },
    { id: 'candles', name: 'Candle Trio', desc: 'Soft, flickering glow.', price: 140, lv: 3 },
    { id: 'chandelier', name: 'Crystal Pendant Light', desc: 'A premium sparkle overhead.', price: 260, lv: 5 }
  ];
  G.TECH = [
    { id: 'pro', name: 'Pro Skin Scanner', desc: 'Shows severity percentages and a heat map when you inspect.', price: 150, lv: 2 },
    { id: 'ai', name: 'Smart Treatment Planner', desc: 'Highlights the recommended tool for your next step.', price: 220, lv: 3 }
  ];

  G.CHALLENGES = [
    { id: 'stars4', text: 'Earn 4 or more stars from 2 clients', goal: 2, test: function (r) { return r.stars >= 4; } },
    { id: 'gentle', text: 'Finish a treatment with no unsuitable products', goal: 1, test: function (r) { return r.unsuitable === 0; } },
    { id: 'improve', text: 'Reach 85 or more skin improvement', goal: 1, test: function (r) { return r.improve >= 85; } },
    { id: 'spf', text: 'Protect 3 clients with sunscreen', goal: 3, test: function (r) { return r.spfDone; } },
    { id: 'order', text: 'Complete a treatment in the right order', goal: 1, test: function (r) { return r.order === 0; } },
    { id: 'analysis', text: 'Spot every concern correctly in one analysis', goal: 1, test: function (r) { return r.analysisPerfect; } }
  ];
  G.ACH = [
    { id: 'first', name: 'First Glow', desc: 'Complete your first treatment.' },
    { id: 'five', name: 'Five-Star Facial', desc: 'Earn a 5-star rating.' },
    { id: 'gentle', name: 'Gentle Touch', desc: 'Finish 3 treatments with no irritation warnings.' },
    { id: 'order', name: 'Order Pro', desc: 'Complete 3 treatments in the right order.' },
    { id: 'analyst', name: 'Sharp Eye', desc: 'Get a perfect analysis 3 times.' },
    { id: 'ten', name: 'Regular Favourite', desc: 'Treat 10 clients.' },
    { id: 'collector', name: 'Shelf Stylist', desc: 'Own 15 products.' },
    { id: 'decor', name: 'Interior Touch', desc: 'Buy a decoration.' },
    { id: 'tools', name: 'Full Toolkit', desc: 'Unlock every tool.' },
    { id: 'owner', name: 'Clinic Owner', desc: 'Reach the top level.' }
  ];

  G.FEEDBACK = {
    great: ['My skin feels so refreshed!', 'I love how hydrated my skin looks.', 'That was such a relaxing treatment!', 'Wow, I can see the difference already.', 'My skin feels much more comfortable.'],
    good: ['That felt lovely, thank you.', 'My skin feels calmer and fresher.', 'Nice! I can see an improvement.'],
    meh: ['It was nice, but I hoped for a bit more.', 'My skin feels a little better, thanks.'],
    low: ['Hmm, my skin feels a bit tight.', 'I think I needed a different treatment.']
  };
})(window.GUC);
