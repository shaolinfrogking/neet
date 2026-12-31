# Game Visuals and Gameplay Playbook

Built on 31 Dec 2026 from the X posts Paul shared about realistic 3D visuals, the Astrocade layer by layer upgrade prompt, addictive game design and how algorithms decide what goes viral. Use this on everything we make. The aim is games that look realistic and play addictively and games and posts that are as shareable and viral as possible.

Sources
- @cryptowluha, "20 tricks make your 3D game look insanely realistic", https://x.com/cryptowluha/status/2138267182588911958
- @PlayAstrocade, "THIS IS WHY YOUR AI GAME DOESN'T LOOK LIKE THE DEMOS", https://x.com/playastrocade/status/2137983661400060115
- @gognaa, "Use these 20 game design tricks to make your game dangerously ADDICTIVE", 2M views
- @vladsvitanko, "How Algorithms Decide What Goes Viral", 5.5M views

## (a) The 20 3D realism tricks

1. Wet the Ground. Darken the ground after rain, put flat mirror puddles only in low spots and add long soft light streaks toward the camera, but never make everything a perfect mirror.
2. Fill the Ground. Scatter thousands of grass blades of varied height, bend and colour, plus flowers, pebbles and dry leaves in uneven groups that move with the wind, because nature is never evenly spaced.
3. Give Water a Bottom. Colour water by depth, clear at the shore then turquoise then deep blue, add foam where it meets sand or rocks and reflect more sky further away.
4. Life in the Eyes. Add a clear glossy layer, fine iris fibres, one small bright reflection and a soft shadow under the upper eyelid, since eyeballs are slightly grey and shiny rather than pure white.
5. Fade the Distance. Let fog thicken with distance and take the sky colour, denser in valleys and warmer near the sun, because grey fog under a blue sky looks like a dirty window.
6. Lower the Sun. Put the sun 10 to 15 degrees above the horizon and to the side of the camera for warm orange light and long cool blue shadows that soften far away, since noon light from above looks flat.
7. Let the Light Through. Let sunlight pass through thin parts like leaves, ears, cloth and wings so they glow in their own colour while bones and veins stay dark.
8. Nothing Is Clean. Put mud near the ground, dust on flat tops and scratches on edges that show bare metal and vary the shininess, because the same dirt everywhere looks like a pattern.
9. Give Metal a Sky. Give every metal an environment map with bright sky, a horizon and dark ground and add fine scratches so the reflections are imperfect.
10. Let It Glow. Use bloom only on the brightest things like lava, fire and lamps, with a soft halo that fades fast and coloured light spilling onto nearby objects, because everything glowing turns the screen to milk.
11. Show How Big It Is. Place tiny people, cars and birds near a giant, use a low camera looking up, let the head fade into light fog and keep the movement slow.
12. Mix Warm and Cold. Light the scene with soft cold blue from the sky or moon plus one warm orange source such as a fire, window or lamp and put the hero between them.
13. Show the Sunbeams. Add a few strong visible sunbeams through gaps in light fog, brightest near the gap and fading out, with dust drifting through them.
14. Darken the Corners. Add subtle ambient occlusion, soft dark shading where objects meet the floor, in corners, under furniture and in gaps, with no dark outlines.
15. Blur the Background. Keep one subject sharp and blur what is far away more with distance, turning far lights into soft round circles and use it for close shots, not during a fight or while running.
16. Leave Footprints. Let feet and wheels push the ground down under each step, raise a small rim around the mark and slowly fill the tracks over time, because flat painted footprints have no depth.
17. Break the Repeat. Hide tiling textures by rotating and flipping tiles at random, adding large light and dark stains across many tiles, giving stones real height and covering the worst spots with moss, cracks or a puddle.
18. Rooms Behind the Glass. Fake rooms behind windows with interior mapping so they shift as the camera moves, vary the light, furniture and curtains and leave some windows dark.
19. Blur the Speed. Add motion blur that grows with speed, keep the player sharp, blur the road, wheels and screen edges and leave the road far ahead clear, but never blur on small camera turns because players feel sick.
20. Round Every Edge. Round the edges of every box, wall and step by 2 to 3 percent of its length so they catch a thin bright line of light and chip a few corners on old stone and wood, since rounding too much looks like soap.

## (b) The full Astrocade layer by layer visual upgrade prompt

From @PlayAstrocade, quoted exactly as posted.

> You're telling your AI agent to "make it look better." Tell it this instead:
>
> "Rebuild the visuals of this scene one layer at a time. Replace basic shapes with detailed models. Give every surface its own material, with roughness and normal maps. Add a moving storm sky that lights the whole scene. Build the water from layered waves, with sky reflections, depth color and foam on the crests. Add one warm light source that spills onto everything near it. Then add rain that hits surfaces, splashes, distance mist, soft bloom and a final color grade. Show me a before and after for each step. Keep the gameplay the same and hold 60 fps."

The video shows each layer landing in turn on a flat cartoon boat scene. The layers are base geometry, detailed models, surface materials, storm sky, rolling waves, water shading, foam, lantern light, rain, splashes, lake mist, bloom and lens and colour grading. The lesson is that one vague request gives a small change, while a layered list with a before and after for each step turns a flat scene into something that looks filmed.

## (c) Ready to paste visual upgrade prompt for a mobile browser game

```
Rebuild the visuals of this mobile browser game one layer at a time. Keep the gameplay, controls and save data the same and hold a steady 60 fps on a mid range phone, dropping gracefully to 30 fps on weaker phones rather than stuttering. Show me a before and after screenshot for each layer.

1. Engine and base. Move the rendering to three.js with WebGL2 where available. Use a portrait camera framed for phones, with a field of view that keeps the player readable on a small screen.

2. Detailed models. Replace every basic shape with a detailed model. Round the edges of every box, wall, step and prop by 2 to 3 percent of its length so each edge catches a thin bright line of light and chip a few corners on old wood and stone. Give characters proper proportions, cloth with folds and faces with glossy eyes that have fine iris detail, one small bright reflection and a soft shadow under the upper eyelid.

3. Materials. Give every surface its own physically based material with roughness and normal maps. Nothing is clean, so add mud near the ground, dust on flat tops, scratches on edges and varied shininess. Give metal an environment map with bright sky, a horizon and dark ground, plus fine scratches so reflections are imperfect. Break repeating floor and wall textures by rotating and flipping tiles, adding large light and dark stains and covering bad spots with clutter, cracks or wear.

4. Lighting. Use one low key light 10 to 15 degrees above the horizon and to the side of the camera, warm in tone, with long cool shadows that soften with distance. Mix it with soft cold fill from the sky or moon and put the hero between the warm and cold light. Add soft shadow maps, subtle ambient occlusion in corners and where objects meet the floor and let light pass through thin cloth, curtains and leaves so they glow.

5. Atmosphere. Add fog that thickens with distance and takes the sky colour. Add a sky that lights the whole scene through an environment map. Where it suits the scene, add visible light beams through windows or gaps with dust drifting in them and rain or weather that hits surfaces and splashes.

6. World detail. Fill floors and outdoor ground with uneven clutter, small props, crumbs, cables, laundry and plants placed in natural groups, never evenly spaced. Fake rooms behind windows with interior mapping, varied in light and curtains, with some windows dark. Let the ground remember movement with small contact marks, scuffs or dents where it makes sense.

7. Post processing. Add soft bloom only on the brightest lights and screens, a final colour grade that ties the palette together, gentle vignette and depth of field only in menus, shops and close up moments, never during play. Add speed blur only when the player moves fast, keeping the player sharp and never blurring on small camera turns. Cap the pixel ratio at 2 and use a half resolution bloom pass on weaker phones.

8. Particles and juice. Add small, readable particles for every action, such as dust puffs, crumbs, sparks, confetti and light streaks. Add squash and stretch, hit flashes, short screen shake on big moments, floating score text and satisfying trails. Every tap, pickup and near miss should have a visual and sound response within one frame.

9. Animation and camera. Give characters idle, move, jump, stumble and celebrate animations with smooth blending, secondary motion on hair, hoodies and blankets and weight in every landing. Let the camera follow with soft damping, a slight look ahead, a small punch in on big rewards and a slow cinematic drift on the title and results screens.

10. Performance. Merge static geometry, reuse materials, use instancing for repeated props, keep shadow maps small, limit real time lights to the key light plus a few baked or fake lights and add a quality setting that turns off bloom, depth of field and extra particles on low end phones. Test on a real phone in portrait.

Keep the art direction consistent, realistic rather than flat cartoon and make every screen look good enough to screenshot and share.
```

## (d) The 20 addictive game design tricks

1. Risk and Reward. Offer a safe slow route and a visibly dangerous route that pays about three times more, but never make the risk so rewarding that the safe route is pointless. Seen in Burnout.
2. Press Your Luck. Let unbanked score grow faster with each success, let the player bank it any time with one button and lose all of it on a slip and never bank automatically. Seen in Tony Hawk's Pro Skater.
3. The Combo Meter. Raise the multiplier with each hit and refill a timer of about 2 seconds, making the streak louder, bigger, brighter and higher pitched and never let one repeated move keep it alive forever. Seen in Devil May Cry.
4. Perfect Timing. Give a perfect window of about 100 ms on the main action for triple effect, a flash and its own sound, while normal timing still works and the cue is visible or audible. Seen in Sekiro.
5. Pick One of Three. After each level pause and offer three random upgrades that change how you play, never three of the same type and with no option always best. Seen in Slay the Spire.
6. Synergy. Give upgrades tags, make at least a third react to other tags and multiply effects rather than only adding and do not balance until nothing feels overpowered. Seen in Balatro.
7. Hard Counters. Use three enemy types that counter each other in a loop, each with a clear shape and colour and spawn them in mixed groups. Seen in Pokémon.
8. One Resource, Two Uses. Use one energy bar for both healing and special attacks, refill it by hitting enemies and usually let the player afford only one. Seen in Hollow Knight.
9. Telegraphed Danger. Give enemies a wind up of about 0.6 seconds with its own pose and sound, a fast strike of about 0.1 seconds and a recovery of about 0.8 seconds where they are open and never use the same wind up for two different attacks. Seen in Punch Out!!.
10. The Power Spike. Give a rare power up that makes the player unstoppable for about 10 seconds while enemies flee and the music changes, flash a warning in the last 3 seconds and keep it rare. Seen in Pac Man.
11. The Comeback. Give better items to players further behind and reduce the help as they catch up, never guaranteeing a win and never slowing the leader for no visible reason. Seen in Mario Kart.
12. The Closing Space. Shrink the safe zone in steps, show the next zone early and damage players outside it, but do not close so fast that players die to the zone rather than each other. Seen in Fortnite.
13. So Close. On the lose screen show one progress bar with where the player died, their best attempt and the goal, with the retry button directly under it and never fake the near miss. Seen in Cuphead.
14. Instant Retry. Restart in under one second with one button, with no menu, loading, confirm or unskippable death animation, resetting state in memory and restarting close by. Seen in Super Meat Boy.
15. The Surprise Reward. Make chests always give something, small most of the time and huge about 1 in 20, guarantee a huge one after 30 chests, add a short reveal build up and never sell the surprise for real money. Seen in Vampire Survivors.
16. Race Your Ghost. Record the best run about 20 times per second, replay it as a see through ghost with no collision and show the live time gap and do not only offer the world record. Seen in Trackmania.
17. The Hidden Shortcut. Put one hidden shortcut in each level with a small visual clue that takes skill and saves 10 to 15 percent of the level time, but do not hide it so well that nobody finds it. Seen in Super Mario Bros.
18. Tension and Release. Pace levels as peaks and rests, giving 20 to 30 seconds with no enemies and calmer music after a big fight, with each peak harder. Seen in Left 4 Dead.
19. Tools That Open the World. Show locked areas early, later give a movement tool that opens them and is useful in normal play and lead the player back. Seen in Metroid.
20. Systems That Collide. Set global rules between elements, such as fire burning grass, wind spreading fire and water putting it out, apply them to every object, the player and enemies and leave fun fair exploits in. Seen in Breath of the Wild.

## (e) How to make the game and its clips and posts shareable and viral

From @vladsvitanko, "How Algorithms Decide What Goes Viral".

The ten mechanics
1. First Hour Gate. Reach is decided in the first 30 to 90 minutes by how fast a small test group engages, so put the sharpest tension or visual payoff in the very first frame.
2. Signal Hierarchy. Signals rank roughly as a reply with an author thread, then bookmarks and saves, then DM or off platform shares, then reposts and quotes, then dwell and media swipes, then passive likes. Reply to thoughtful comments in the first hour.
3. Negative Signal Trap. Mutes, blocks, "not interested", fast scroll pasts and app exits throttle reach hard, so aim for high intent saves and real debate, never cheap bait.
4. Interest Graph Clustering. Niche clarity beats broad topics, because random topics make noisy signals and kill distribution. Stay sharp in one or two core lanes.
5. Bridge Mechanism. Passing roughly 10K to 50K views needs cross cluster reach, so write from niche expertise but frame it so an outsider gets it in one glance.
6. Dwell Time Physics. Viewport dwell, image expansion and carousel swipes count, so make the first frame readable in two seconds and the full asset worth two minutes. Multi image portrait sets add swipe events.
7. Bookmark to Like Ratio. A bookmark rate above 1 percent and a ratio near or above 1 to 1 signals utility. Ask whether a stranger would feel regret if they lost this post.
8. Quote Ratio and Debate Loops. Quotes push a post into a second follower graph, so take a specific stance and challenge ideas or industry consensus, never a person.
9. Dark Social Multiplier. Private shares on WhatsApp, iMessage, Discord and Slack are ultra high conviction. Use the group chat test and ask what two word caption a friend would write.
10. Format Fatigue and Half Life. Formats decay as copycats flood in, so borrow the underlying mechanic early, within the first 48 hours and change the topic, angle and identity.

Also noted
- Small accounts have an advantage because engagement is judged per impression, so judge outliers by views divided by followers.
- Three breakout archetypes. The reference monograph earns bookmarks and dwell and lasts 48 to 72 hours. The live debate stance earns replies and quotes and lasts 6 to 18 hours. The insider receipt or first hand data earns private shares and trust and lasts 24 to 48 hours. Rotate all three.
- Cut generic tips, recycled quotes and polite summaries.
- Pre publish check. Is it clear in 2 seconds, worth saving or quoting, free of cheap bait and readable outside your bubble?

How to apply this to a game
- Make the first two seconds of play and of every clip instantly readable, with the hero, the goal and the danger clear at a glance.
- Build share moments into play, such as huge combos, power spikes, near misses, funny fails and surprise rewards and add a one tap clip or screenshot share on the results screen with the score and a link.
- Give results screens a bold, portrait friendly card that looks good in a feed and carries the game name and link.
- Keep the game in one clear lane, here the NEET lifestyle, so the algorithm and the community know who it is for, while the humour reads to outsiders in one glance.
- Post in the first hour with a strong first frame, reply to comments quickly and invite saves with useful posts such as tips, lore and behind the scenes.
- Rotate dev logs, debate posts like "is staying in the new flex" and first hand results such as play counts and community reactions.
- Make paid cosmetics and holder items look next level, so owners want to show them off.

## (f) NEET rebuild brief

Ready to paste prompt for the coding agent that rebuilds NEET at https://shaolinfrogking.github.io/neet/ (repo https://github.com/shaolinfrogking/neet).

```
Rebuild NEET, the portrait mobile browser game at https://shaolinfrogking.github.io/neet/, so it is much more exciting, fun and playable, like the most popular casual mobile hits. Owner feedback says some of the current missions were not fun, so redesign every mission from scratch.

CURRENT GAME, FOR REFERENCE
The live build is a 2D canvas game called NEET with five story days. Monday is tapping alarms and holding the blanket. Tuesday is dragging to sneak to the fridge. Wednesday is swiping job centre and recruiter messages left to bin or right to keep. Thursday is dashing to the takeaway and hiding from Mum. Friday is an interview where you pick an answer and tap glowing spots when the interviewer looks down. It has six characters, Pip, Rin, Biscuit, Juno, Moss and Kite, each with a special move, plus Endless and Daily modes, a small cosmetics shop and local saves. Keep the characters, the day structure, Endless, Daily and saves, but replace the missions.

THEME
Remove every "To the Moon", chart, candle, diamond hands, paper hands, rug and trading reference, including character blurbs, story text, ability names, floating text and results screens. The game is entirely about the NEET lifestyle as a generational thing. Staying in, gaming, sleeping in, snacks, takeaways, avoiding jobs, dodging Mum, the job centre, recruiters, family interviews and "so what do you do all day" questions. Keep the title NEET with "Not in Employment, Education, or Training" underneath and keep the $NEET style of black, white and grey with a bright green accent and grey bevelled NEET lettering, now rendered with realistic materials.

KEEP
Keep the real $NEET holder perks, the cosmetics shop and tipping, with payments going to the public Solana wallet 8ax2v23nfGXV4X6KF6fAWHCHkkVG57AQGd725DCgMJqs. There are no real coin prizes for top scores. Anything bought with real NEET must feel next level, with premium 3D previews, shine, particles and a reveal moment. Keep the new synth pop soundtrack and make it react to gameplay by adding layers as combos rise, changing during power spikes and calming in rest moments.

LOOK
Make it look realistic, not flat cartoon. Use three.js with physically based materials, roughness and normal maps, proper lighting, soft shadows, ambient occlusion and post processing with bloom only on bright screens and lamps, colour grading and fog. Build it layer by layer. Replace basic shapes with detailed models with rounded edges. Give the bedroom, hallway, kitchen and street real materials, clutter and wear. Light scenes with a low warm sun or lamp mixed with cool screen light and window light and let screens glow on faces. Keep it smooth on phones with a 60 fps target, capped pixel ratio, instancing, small shadow maps and a low quality setting.

CORE FEEL, FOR EVERY MISSION
Tight controls. Respond to input within one frame, use generous hit boxes, swipe thresholds that forgive small slips, input buffering of about 100 ms and no lag from animations.
Quick wins. Give the player a success within the first 3 seconds, such as a pickup, a perfect hit or a combo.
Escalating challenge. Start gentle, then add speed, new hazards and mixed threats in clear steps, with short rest beats between peaks.
Satisfying feedback. Every action gets sound, particles, squash, a small camera punch and haptic vibration where the phone supports it. Combos rise in pitch.
Short sessions. Each mission lasts 30 to 90 seconds. Retry in under one second with one tap and show a "so close" bar on failure with where you got to, your best and the goal.
Readable. One thumb play in portrait, clear shapes and colours for each threat and telegraphed danger with a wind up before it strikes.
Always something next. Chain missions, daily goals, character unlocks, cosmetics and pick one of three upgrades between missions.

MISSIONS, REDESIGNED FROM SCRATCH

1. Monday, Snooze Hero. A rhythm tap game in bed.
Play. Alarms, phone pings and Mum knocking send pulses down lanes toward a snooze line in time with the synth pop beat. Tap each lane as the pulse hits the line. A hit inside about 100 ms is PERFECT, gives triple points, a bright green flash and a satisfying crunch and normal hits still count. Holding the blanket button between beats keeps warmth up. Every so often a golden "five more minutes" power up makes every hit perfect for about 8 seconds while the music lifts.
Escalation. The tempo rises, lanes multiply from two to four and double pulses and fake pulses that must not be tapped appear later.
Why it is fun. It borrows the beat locked timing and perfect windows of rhythm hits like Beatstar and Piano Tiles, plus the perfect timing trick. Tapping on the beat feels great instantly, combos build pitch and glow and missing by a hair makes you want one more go.

2. Tuesday, Midnight Snack Run. A stealth runner through the dark house.
Play. The NEET auto runs from the bedroom to the fridge. Swipe left or right to change lane, swipe up to hop over laundry and swipe down to slide under the cat. Floorboards creak if you land hard, so time landings on rugs for bonus points. Snacks on the way fill a combo meter. A risky high shelf route holds rare snacks worth three times more but passes closer to Mum's door.
Escalation. More obstacles, moving hazards like the robot vacuum and the cat and Mum's bedroom light flicking on, which forces you to freeze with a well timed slide.
Why it is fun. It uses the four swipe controls, coin trails, risk routes and instant restarts that make Subway Surfers a one more run game, with stealth tension on top. Flow comes from chaining clean moves and near misses give a slow motion flash and bonus points.

3. Wednesday, Notification Swipe. A fast sorting game with a twist.
Play. Messages fly in on a phone. Swipe left to bin job centre letters, recruiter messages and "any jobs going" texts and swipe right to keep mate invites, snack deals and game updates. Some messages are disguised, like a recruiter posing as a mate and reveal themselves with a small tell you learn to spot. A streak of correct swipes builds a multiplier and a wrong swipe breaks it but does not end the run unless the productivity meter fills.
Escalation. Messages arrive faster, disguised ones become more common and double messages need two quick swipes.
Why it is fun. It borrows the snap decisions and streak pressure of swipe hits like Reigns and the satisfying flick feel of card sorting games, with the hard counter idea of reading each type at a glance. It is quick, funny and easy to learn and the disguised messages keep it sharp.

4. Thursday, Takeaway Dash. A runner to the front door and back.
Play. The doorbell rings. Run from the bedroom to the front door in a side scrolling dash, tapping to jump, holding to slide under washing lines of laundry and grabbing the bag before the driver leaves. Then carry it back while Mum patrols. Hide behind doors or in the laundry basket when her torch sweeps. Carrying the bag slows you slightly, so decide whether to grab bonus snacks on the way back, which is a press your luck choice, because getting spotted loses the bonus snacks.
Escalation. The timer tightens, Mum patrols faster and new obstacles appear on the return trip.
Why it is fun. It mixes runner jumping from endless runners with hide and seek tension from stealth hits, plus press your luck. The race to the door is exciting, the sneaky return is tense and the relief of reaching the sofa with the food is the payoff.

5. Friday, Interview Escape. A timing and bluff game.
Play. At a family arranged interview, answer questions by choosing one of three replies, where the funniest NEET answer is not always the safest and some answers raise suspicion less but score more. Between questions the interviewer looks down to write notes. While they look down, tap to edge toward the exit or grab items like a biscuit or the fire exit sign. When they look up, which is telegraphed by a pen tap and a glance, you must stop. Fill the escape meter to slip out before anyone offers a start date.
Escalation. The interviewer looks up more often and sooner and questions get harder to bluff.
Why it is fun. It borrows the red light, green light tension of Squid Game style timing games and the bluffing humour of dialogue games. The risk of moving one more step while they write is thrilling and the comedy of the answers makes it shareable.

6. Weekend, Sofa Survivor. A one thumb survivors mode.
Play. Sit on the sofa with a controller and survive waves of interruptions. Mum bringing chores, recruiters, alarm clocks, relatives asking about jobs and the doorbell. Drag anywhere to move around the living room. Attacks fire automatically, such as thrown cushions, controller beams and snack tosses. Defeated interruptions drop XP snacks and each level up pauses for a pick one of three upgrade, such as faster throws, a wider cushion arc or a blanket shield. Some upgrades combine into bigger evolved powers, like cushions plus snacks becoming a snack storm. Rare power ups such as "Do Not Disturb" make you unstoppable for about 10 seconds.
Escalation. Waves grow, new interruption types arrive and a big boss such as the family dinner appears near the end, followed by a calm beat.
Why it is fun. It borrows the one thumb movement, auto attacks, XP gems and level up choices of Vampire Survivors, plus synergy and power spike tricks. You feel weak at first and overpowered later and every run builds a different combination.

7. Endless, The Long Lie In. A rising difficulty remix.
Play. An endless run that strings together short bursts of the other missions, changing every 20 to 30 seconds, with speed and hazards rising over time. Between bursts, pick one of three upgrades. Bank your run score at rest points, or press on for a growing multiplier.
Why it is fun. Variety stops repetition, the rising difficulty creates tension and banking or pushing on adds risk. It is built for chasing your own best and racing your ghost.

8. Daily, Today's Vibe. A daily challenge.
Play. One seeded mission each day with a twist rule, such as double speed, no blanket or snacks only. Everyone gets the same layout that day, so results are easy to compare and share.
Why it is fun. A fresh twist each day gives a reason to come back and a shared daily layout makes results worth posting.

BETWEEN MISSIONS
After each mission, offer pick one of three upgrades with tags and synergies. Show a surprise reward chest that always gives something, usually small and rarely huge. Show progress toward the next character or cosmetic.

SHARING
Add a one tap share on results screens that creates a portrait card with the score, combo, character and game link. Build in share moments such as power spikes, huge combos, near misses and funny fails.

DELIVERY
Keep it a static browser build that works on itch.io, Game Jolt and GitHub Pages. Test in portrait on a real phone. Report what changed, with before and after screenshots of visuals and a short note on each mission.
```

## Money making opportunities

- Cosmetics and holder items paid in real $NEET send payments to Paul's wallet, so premium looking items and reveals directly support income.
- Tips in $NEET add a second small income stream from fans who enjoy the game.
- If the $NEET community adopts the game, it can grow Paul's reach on X and bring more players and buyers.
- Portal launches on itch.io, Game Jolt and CrazyGames can bring ad or sponsorship income later and popular games can move to app stores.
- The playbook itself can become shareable posts, such as a carousel of the 20 realism tricks applied to NEET, which suits bookmarks and saves.
