# Sofa Showdown

A living-room quiz game for up to 8 players with USB buzzer controllers (the red-button, four-colour
kind). It runs in Google Chrome on a Mac or Windows PC. Players join with their buzzers, pick a name and avatar, then
play through several rounds of different types, on a TV-studio set with spotlights and marquee lights. A **Christmas theme** and a **game admin page** let you
change the look, rounds, timers and points.

![The lobby, with six players joined on two buzzer sets](docs/screenshots/lobby.png)

---

## Contents

1. [What you need](#what-you-need)
2. [Starting the game](#starting-the-game)
3. [Players: joining, names and avatars](#players-joining-names-and-avatars)
4. [Game admin: rounds, timers and points](#game-admin-rounds-timers-and-points)
5. [Playing a game](#playing-a-game)
6. [Round types](#round-types)
7. [Music rounds](#music-rounds)
8. [Described Badly](#described-badly)
9. [Picture rounds](#picture-rounds)
10. [Christmas theme](#christmas-theme)
11. [Questions](#questions)
12. [Question packs: make your own](#question-packs-make-your-own)
13. [Controls](#controls)
14. [Buzzers: connecting and pairing](#buzzers-connecting-and-pairing)
15. [Troubleshooting](#troubleshooting)
16. [Testing on a TV](#testing-on-a-tv)
17. [Files](#files)

---

## What you need

- A Mac or Windows PC with **Google Chrome** (Microsoft Edge also works on Windows). Safari and Firefox can't
  talk to USB buzzers.
- **Python 3** to run the small local web server. macOS usually has it already: type `python3 --version` in
  Terminal to check. On Windows, install it free from [python.org](https://www.python.org/downloads/) and tick
  **Add python.exe to PATH** during setup.
- Up to **two buzzer sets** (4 buzzers each, so 8 players). Wired and wireless (SLEH-00096) sets both work.
- No buzzers? Up to 4 people can play on the Mac's keyboard instead (see [Controls](#controls)).

## Starting the game

**On a Mac:**

1. Plug in the buzzer receivers.
2. Double-click **`Start Sofa Showdown.command`**. It starts a local web server and opens the game in Chrome
   at http://localhost:8765. The first time, macOS may block it: right-click it, choose **Open**, then **Open** again.
3. Leave the Terminal window it opens running while you play. Close it to stop the server.
4. Press **F** for full screen. This works best on a TV connected to the Mac.

**On Windows:**

1. Plug in the buzzer receivers. Windows sets them up by itself; no drivers are needed.
2. Double-click **`Start Sofa Showdown.bat`**. It starts the server and opens the game in Chrome (or Edge if
   Chrome isn't installed). The first time, Windows may show "Windows protected your PC": click **More info**,
   then **Run anyway**.
3. Leave the black Command Prompt window open while you play. Close it to stop the server.
4. Press **F** for full screen.

Tested on Windows 10 with Chrome: the buzzers, their lights and a music round all work.

Things that can differ on Windows:

- **Buzzer lights:** they work on Windows 10, but Windows is stricter than macOS about the message that switches
  them on. If your buzzers work but their lights don't, that's the likely cause; everything else still plays normally.
- **Avatars on Windows 10:** a few newer emoji (🥸, 🐻‍❄️, 🧑‍🎄) may show as a box or as two separate pictures.
  Windows 11 shows them all.
- Settings, names and the admin page's line-up are saved per computer, so a Mac and a PC each keep their own.

## Players: joining, names and avatars

Click **🔌 Connect buzzers** in the lobby and choose the *Buzz* device. Do this **once for each set**:
click the button again for the second set. Chrome remembers the sets, so next time they connect by themselves.
When a set connects, all four of its red lights **blink three times**.

On a buzzer:

| Button | In the lobby |
|---|---|
| 🔴 Red | Join, or leave if already joined |
| 🔵 Blue / 🟠 Orange | Previous / next avatar |
| 🟢 Green | Change colour |
| 🟡 Yellow | Type your name with the buzzer |

Names, avatars and colours are remembered for each buzzer, so everyone keeps their own next time.
A joined player's buzzer light stays on.

**Typing your name with the buzzer.** Press 🟡 yellow and a letter wheel appears on your card:

| Button | While typing a name |
|---|---|
| 🔵 Blue / 🟠 Orange | Previous / next letter. Hold to scroll quickly. |
| 🟢 Green | Add the letter |
| 🟡 Yellow | Delete the last letter. Hold to delete more. |
| 🔴 Red | Done |

Capitals are automatic: a capital at the start of the name and after a space or hyphen, lowercase
everywhere else. The wheel also has a space, `-`, `!` and the digits 0–9. Names can be up to 14
characters. A default name such as "Player 3" is cleared when you start typing, and a real name is
kept so you can edit it. Several players can type at the same time. If someone is still typing when the
game starts, their name is saved as it stands.

![Two players typing their names with the letter wheel](docs/screenshots/name-entry.png)

You can also click a name on screen and type it on the Mac's keyboard.

## Game admin: rounds, timers and points

Click **⚙️ Rounds, timers & points…** in the lobby, or open http://localhost:8765/admin.html.
Everything saves as you type, and an open lobby updates by itself.

![The admin page: round line-up with categories, and saved quizzes](docs/screenshots/admin.png)

**Round line-up.** Decide which rounds to play, in what order:
- Pick a **preset** as a starting point: Quick (3 rounds), Standard (4), Party (5), Picture Show (5, with both picture rounds), Family Night (5, with a Described Badly round), Music Night (5, with three music rounds) or Marathon (6).
- Each row has a **round type**, a number of **questions** (1–50), a **category** and an optional **custom title**,
  for example "Family Buzz-Off". Rounds of the same type can appear more than once.
- **Pack:** once you've made [your own packs](#question-packs-make-your-own), a round can take its questions, films or
  songs from one of them. Question rounds start on **Lobby's questions** (whatever the lobby's *Questions from* says);
  Described Badly and music rounds start on their built-in films and songs. The category and decade lists then show
  that pack's categories and decades. If a round needs more questions than its pack has, it tops up from the lobby's questions.
- **Category:** "Any category" mixes everything. Pick one (for example Space, Sport or Christmas Films) and
  that round only asks questions from it. The list shows the categories of the general, Christmas and your own
  packs. A general category works in the Christmas theme too. If a round needs more questions than the category
  has, it finishes with a mix and says so. Described Badly rounds bring their own questions, so they show a dash.
- **Decades (music rounds):** music rounds have a decades list instead, with a tick box for each decade. It
  starts on **All decades**. Untick decades to play, say, only songs from the 1980s and 1990s. The round's intro
  screen shows the decades. Decade Detective then only offers the decades you ticked as answers (up to four of them).
- **Pictures (picture rounds):** picture rounds have a list of picture sets instead: Landmarks, Animals, Famous
  Faces, Flags, Food, Christmas and My Pictures, with how many pictures each has. It starts on **All pictures**
  (everything except Christmas, which is included when the Christmas theme is on). Tick only **📁 My Pictures** for a
  round of your own photos. Your own picture packs are listed at the bottom, and are only used when ticked.
  If you tick just one decade, it offers that decade and its neighbours, so there's still a choice.
- **↑ / ↓** reorder rounds, **✕** removes one, and **＋ Add round** adds one at the end.
- The **max time** column and the summary give the longest each round and the whole game can take.

**Saved quizzes.** Type a name and click **💾 Save current quiz** to keep the line-up (with its categories, decades and
titles) and all the timers and points. Each saved quiz has:
- **Load**, which makes it the current set-up again;
- **⬇**, which downloads it as a `.sofa-quiz.json` file, for safe keeping or to copy to another computer;
- **✕**, which deletes it.

**📂 Load from file…** adds a downloaded quiz, for example one made on the Mac, to the list on the Windows PC.

**Round types: timers and points.** Each round type has its own settings, which apply to every round of that type:
- Every timer: answer time, buzz-in and answer windows, betting time, and how long the answer stays on screen.
- Points: points for right answers, penalties for wrong ones, and the four bets in High Stakes.
- A **gold dot** marks a setting changed from the default. **Reset to defaults** sets that type back.
- **Players will see** shows the rules text players will get on the round's intro screen.
- **Reset everything to defaults** at the bottom resets both the line-up and all round types.

Changes made during a game apply from the **next round**. The current round keeps its settings.

> Settings are stored in Chrome on this Mac. Open the admin page and the game in the same Chrome so they
> share them.

## Playing a game

Click **Start game ▶**, or press Enter. Each round begins with an intro screen explaining its rules.
Anyone presses **red** (or the host presses Enter) to begin.

![A round intro screen](docs/screenshots/round-intro.png)

Answer with the button whose colour matches the answer. From top to bottom on the buzzer, they are
**blue, orange, green, yellow**. Answers lock in on the first press. A ✔ shows who has answered, and the
buzzer lights show who still needs to.

| Answering | The answer reveal |
|---|---|
| ![Question screen with four coloured answers](docs/screenshots/question.png) | ![Reveal: correct answer highlighted, avatars beside the answers they picked, points awarded](docs/screenshots/reveal.png) |

Some rounds play differently:

| Hit the Red: first to buzz answers | High Stakes: bet before you see the question |
|---|---|
| ![Buzz-in round: Dad's wrong answer is crossed out and Mary-Jo has buzzed in](docs/screenshots/buzz-in.png) | ![Betting screen showing the category and four bets](docs/screenshots/wager.png) |

In **Hit the Red**, the buzzers open after a few seconds' reading time. Anyone who presses red too early is frozen ❄️:
the banner names them, their chip turns icy blue with a countdown, and their buzzer light blinks and then stays off
until the freeze ends. Pressing again while frozen starts the freeze again.

![Hit the Red: the buzzers are open, and Dad and Ollie are frozen for pressing too early, with one second left](docs/screenshots/frozen.png)

After each round there's a scoreboard, and after the last round a podium with confetti. On the final screen,
the winner's buzzer flashes. **Play again** keeps the same players. **Change players / settings** goes back
to the lobby.

| Scores after a round | The winner |
|---|---|
| ![Scoreboard with animated bars](docs/screenshots/scoreboard.png) | ![Final podium](docs/screenshots/final.png) |

## Round types

The rules are listed with their **default** settings. You can change every number on the [admin page](#game-admin-rounds-timers-and-points).

| Round | Christmas name | How it works | Default timers | Default points |
|---|---|---|---|---|
| 🔥 **Warm-Up** | 🥧 Mince Pie Warm-Up | Everyone answers every question | 15 s to answer | +500 if right |
| ⚡ **Quick Draw** | 🦌 Reindeer Rush | Everyone answers; faster right answers score more | 12 s to answer | up to +1000, at least +100 |
| 🔴 **Hit the Red** | 🔴 Red Nose Dash | First to press red answers; a wrong answer locks you out of that question. The buzzers open after a few seconds' reading time, and anyone who presses early is frozen ❄️ for a few seconds | 4 s to read, 15 s to buzz in, 6 s to answer | +500 right, −250 wrong |
| 💰 **High Stakes** | 🎁 Santa's Sack | See the category, bet with a colour, then answer | 10 s to bet, 15 s to answer | win or lose your bet: 1000 / 750 / 500 / 250, highest on blue (no bet = 250) |
| 🌩️ **Lightning Finale** | 🛷 Sleigh Ride Finale | Rapid fire with a short clock | 7 s to answer | +250 right, −250 wrong |
| 📻 **Decade Detective** | 🕰️ Christmas Time Machine | A song plays; pick the decade it came out | 20 s to answer | +500 right, up to +250 more for speed |
| 🎤 **Who Sings It?** | 🎤 Who Sings This Christmas? | A song plays; pick the artist | 20 s to answer | +500 right, up to +250 more for speed |
| 🎧 **Song Spotter** | 🔔 Jingle Spotter | A song plays; pick the title | 20 s to answer | +500 right, up to +250 more for speed |
| 🙃 **Described Badly** | 🎀 Badly Wrapped Films | A family film described really badly; pick the film. Goes from easy to sneaky | 20 s to answer | +300 easy, +500 medium, +750 sneaky |
| 🖼️ **Picture This** | 📸 Christmas Snapshot | A picture appears; pick who or what it is | 15 s to answer | +500 if right |
| 🧩 **Peek-a-Boo** | 🚪 Advent Doors | A picture hides behind tiles that flip away one by one; answer early for more points, one go each | 20 s to answer (fully shown after 17 s) | up to +1000 for a right answer straight away, at least +100 |

The answer stays on screen for 4.5 s after each question (2.8 s in the Lightning Finale, 6 s in music rounds, 5 s in Described Badly and the picture rounds). Scores never go
below zero.

## Music rounds

The three music rounds play a **30-second clip** of a hit song while everyone answers (up to 60 seconds; the clip starts again if the answer time is longer than 30). The music keeps going
while the answer is shown, with the album cover, the title, the artist and the year.

| A song playing | The answer |
|---|---|
| ![Decade Detective question with the music bars](docs/screenshots/music-question.png) | ![Answer screen with the album cover, title, artist and year](docs/screenshots/music-reveal.png) |

- **Songs:** 1,440 well-known hits, 180 from each decade from the 1950s to the 2020s (mostly UK hits), and about 50 Christmas hits from the 1940s
  on. They're listed in `music-songs.js` with the year each song first came out. With the Christmas theme
  on, the Christmas songs come first.
- **Decade Detective** offers four decades in a row, in time order, one of them right. If the round is limited to
  some decades, it offers only those. With a decade limit, the wrong answers in all three music rounds come from
  the chosen decades too. **Who Sings
  It?** and **Song Spotter** take their wrong answers from songs of a similar era, so they're not too easy.
- **Clips come from Apple's free iTunes preview service**, so music rounds **need internet**. No Apple
  account or Apple Music subscription is needed. The game picks the original recording, not a live
  version, remix or cover.
- **No internet?** The round carries on with normal quiz questions, and a message says why.
- Songs a household has heard recently are saved for later games, as with questions.
- **Volume:** use the Mac's volume. The 🔊 button mutes the music along with the sound effects.

**Adding songs:** `music-songs.js` is encoded, so run `python3 tools/questions.py decode`, add lines to
`questions-src/music-songs.js` in the form `['Title', 'Artist', year],`, then run `python3 tools/questions.py encode`. Use the year the
song was first released, because that's the answer in Decade Detective. If Apple has no clip for a song,
the game skips it.

## Described Badly

A family film, summed up as badly as possible: *"A cowboy gets jealous when a delusional astronaut steals his
best friend, so he accidentally pushes him out of a window."* Everyone picks the film.

![Described Badly question](docs/screenshots/described-badly.png)

- Each round starts **easy** and finishes **sneaky** (🟢 🟠 🔴 in the top corner), and sneakier films score more.
- When the answer is shown, the film's title and year appear under the description.
- There are 120 family films and 60 Christmas films. With the Christmas theme on it's called **Badly Wrapped
  Films** and uses the Christmas films first.
- Films a household has seen recently are saved for later games.

**Adding films:** [decode the packs](#editing-the-built-in-packs), then add lines to
`questions-src/described-badly.js` in the form `['easy', 'Film title', year, 'Bad description'],` (the level is
`easy`, `medium` or `sneaky`) and encode them again. The wrong answers are other films from the same list.

## Picture rounds

Two rounds with a picture on screen and four answers to pick from.

| 🖼️ Picture This | The answer |
|---|---|
| ![Picture This: a photo of a cockatoo with four bird names to pick from](docs/screenshots/picture-question.png) | ![Answer screen: the name under the picture, avatars beside the answers they picked](docs/screenshots/picture-reveal.png) |

| 🧩 Peek-a-Boo: tiles flip away as the clock runs | 🚪 Advent Doors: the same round in the Christmas theme |
|---|---|
| ![Peek-a-Boo: most of the picture still hidden behind purple tiles, worth 1000 points now](docs/screenshots/peek-a-boo.png) | ![Advent Doors: numbered red and green doors opening over a photo](docs/screenshots/advent-doors.png) |

- **Picture This:** the picture appears, and everyone picks who or what it is.
- **Peek-a-Boo:** the picture starts almost hidden behind 24 tiles, which flip away one at a time until it's all
  showing, a few seconds before the clock runs out. A right answer scores more the sooner you give it: the
  banner shows what an answer is worth right now. Everyone gets **one go**, so it's a gamble: guess early for big
  points, or wait and see more. In the Christmas theme the tiles are numbered **advent doors** that open in order.
- **Pictures:** about 500, in six sets: 84 landmarks, 111 animals, 134 famous faces (mostly UK), 69 flags, 76 foods
  and 35 Christmas things. The wrong answers come from the same set, and from alike pictures where possible:
  flags from the same part of the world, a famous woman with other women, birds with birds. With the Christmas
  theme on, the Christmas pictures come first.
- **They come from Wikimedia Commons** (the pictures used on Wikipedia), so these rounds **need internet**. Each picture
  is credited when the answer is shown. **No internet?** The round carries on with normal quiz questions, and a
  message says why.
- Pictures a household has seen recently are saved for later games, as with questions.

### Your own pictures

Put pictures in the **`pictures`** folder next to the game, then tick **📁 My Pictures** for a picture round on the
admin page (or leave the round on All pictures to mix them in). Family photos, baby pictures, pets, places you've
been on holiday: anything works.

- **The file name is the answer:** `Auntie Sue.jpg`, `Our first house.png`. For a second picture with the same
  answer, add a number in brackets: `Auntie Sue (2).jpg`.
- **Sub-folders** such as `pictures/Pets/` keep things alike: the wrong answers come from the same folder where
  possible, and the folder name shows as the category.
- You need **at least 4 different answers**, because there are 4 buttons. The admin page shows how many pictures it found.
- Your pictures don't need internet, and the `pictures` folder is ignored by git, so family photos stay on this computer.

**Adding built-in pictures:** [decode the packs](#editing-the-built-in-packs), then add lines to
`questions-src/pictures.js` in the form `['Answer', 'group'],` (or `['Answer', 'group', 'Wikipedia page title'],` if the
page has a different name). Then run `python3 tools/check_pictures.py --pin`, which fills in each page's main picture
and checks that every picture exists, and encode the packs again. The group only decides which wrong answers go
together. Have a look at the picture the tool picked: if it's a map or logo, the tool warns you, and
`python3 tools/check_pictures.py --page "Page title"` lists the other pictures on that page to choose from.

## Christmas theme

In the lobby, choose **Theme → 🎄 Christmas**. It's switched on automatically in December. You get:

- the studio set dressed for Christmas: snow, fairy lights, warm spotlights, a snowy stage with a tree either side, twinkling coloured bulbs round the question board and snow-capped name plates
- festive round names (see the table above)
- Christmas avatars: 🎅 🤶 🦌 ⛄ 🧝 🎄 🍪 🎁 …
- sleigh bells and chimes, with a *Jingle Bells* fanfare on the scoreboard and final screen
- snowflakes and presents instead of confetti

| Christmas lobby | Christmas question |
|---|---|
| ![Christmas lobby with fairy lights and snow](docs/screenshots/xmas-lobby.png) | ![Christmas question screen](docs/screenshots/xmas-question.png) |

## Questions

Choose the source under **Questions from** in the lobby:

| Source | What it is |
|---|---|
| 🎄 **Christmas pack** | 420 festive questions, 60 in each of 7 categories (`christmas-questions.js`), topped up with general ones if a game needs more |
| 🎄 **Christmas + general** | Both packs mixed together |
| **General pack** | 660 family questions, 60 in each of 11 categories, including **2026 in Review** (`questions.js`) |
| **Online (Open Trivia DB)** | 50 random questions from the free [Open Trivia DB](https://opentdb.com), with a choice of difficulty (needs internet) |
| **General + online** | Both mixed |
| 📝 **Your question packs** | Packs you made on the [question packs page](#question-packs-make-your-own), listed under *My packs* |
| **Pack from a file (.json)** | A `.json` file you load with **📂 Load pack** |

Questions you've already played are kept aside, so new games use unseen ones first.

**A pack from a file.** The [question packs page](#question-packs-make-your-own) is the easiest way to make your own
questions. You can also write a `.json` file in either of these formats (both can be mixed), and load it in the lobby
or import it on the question packs page:

```json
[
  { "category": "Our Family", "question": "Who burnt the toast at Christmas?",
    "correct": "Dad", "wrong": ["Mum", "Grandma", "The dog"] },
  ["Movies", "Which film has a shark called Bruce?", "Finding Nemo", "Jaws 2", "Shark Tale", "Moana"]
]
```

Each question needs one correct answer and at least three wrong ones. The answers are shuffled during play.
You can also add questions to the built-in packs, as below.

### Editing the built-in packs

`questions.js`, `christmas-questions.js` and `described-badly.js` are stored base64-encoded, so nobody browsing
the repo sees the answers by accident. The game decodes them when it loads. It only stops people reading the answers
by accident: anyone who wants to can decode them. To edit them, from the game folder:

```sh
python3 tools/questions.py decode   # writes readable copies to questions-src/
#   ...edit the files in questions-src/ (same format as before: [category, question, correct, wrong, wrong, wrong])
python3 tools/questions.py encode   # writes the game's packs again
python3 tools/questions.py status   # shows whether questions-src/ has changes not yet encoded
```

On Windows use `py` instead of `python3`. `questions-src/` is ignored by git, so the plain text is never committed.
`decode` won't overwrite edits you haven't encoded yet (add `--force` to throw them away). If Node.js is installed,
`encode` also checks each file for JavaScript mistakes first. `music-songs.js` (the songs for the music rounds,
with the years that Decade Detective asks about) and `pictures.js` (the picture rounds) are encoded the same way.

## Question packs: make your own

Click **✏️ Question packs…** in the lobby (or **✏️ Question packs** on the admin page), or open
http://localhost:8765/editor.html. Make packs of your own:

| Kind of pack | Used by | Each item |
|---|---|---|
| ❓ **Quiz questions** | Every round except music, Described Badly and picture rounds | Category, question, right answer, 3 wrong answers |
| 🙃 **Described Badly films** | Described Badly (at least 4 films) | Level (easy, medium or sneaky), film title, year, bad description |
| 🎵 **Music songs** | The music rounds (at least 4 songs) | Song title, artist, year it first came out |
| 🖼️ **Pictures** | The picture rounds (at least 4 different answers) | Answer, group, picture |

![Editing a question pack](docs/screenshots/editor-questions.png)

- **＋ New pack** makes a pack: give it a name and pick its kind. **＋ Add** adds a row. Type straight into the table.
- The **Status** column says what each row still needs ("Needs 3 wrong answers"), and spots repeats. The game skips
  unfinished rows, so you can save half-done work and come back to it.
- **💾 Save** (or **Cmd+S** / **Ctrl+S**) saves the pack. The page warns you before you leave with unsaved changes.
- **📋 Paste rows…** adds many at once: copy rows from Excel, Numbers or Google Sheets and paste them, with the columns
  in the order the table shows. A header row is skipped.
- **⬇** downloads a copy of the pack, **🗑** deletes it, and **📂 Import…** turns a downloaded pack (or an old
  one-file question pack) back into a pack.
- **The built-in packs** are on the left too. They can't be changed here, but you can tick questions, films, songs or
  pictures to **copy** them into one of your packs (and change them there), or **🙈 hide** them so they never come up in a game.

Then pick your packs on the [admin page](#game-admin-rounds-timers-and-points) in the **Pack** column, or choose a question
pack for the whole game in the lobby's **Questions from**.

![Rounds using your packs on the admin page](docs/screenshots/admin-packs.png)

**Songs are checked on Apple Music.** The music rounds play a 30-second clip of each song from Apple Music, so when you
add or change a song, the page looks it up straight away with the same search the game uses. It shows
**🍎 On Apple Music**, or **No clip on Apple Music** if it can't find one (the game would skip that song: check the
spelling of the title and artist). **▶** plays the clip the game will use. If Apple's nearest release is more than a
year away from the year you typed, it says so, because Decade Detective asks about that year.
**🍎 Check on Apple Music** checks every song in the pack. Apple allows about 20 searches a minute, so a big pack takes a
while. The results are remembered in this browser.

![A song pack checked on Apple Music](docs/screenshots/editor-songs.png)

**Pictures** can be a picture from Wikipedia, a picture anywhere on the web (paste its address), or one from the
[`pictures` folder](#your-own-pictures). **🔍** searches Wikipedia and your pictures folder: click a picture to use it.
Click a thumbnail to see it bigger. The **Question on screen** box sets what players are asked, for example "Whose pet is this?".

![Finding a picture on Wikipedia](docs/screenshots/editor-picture-search.png)

**Where packs are kept.** Each pack is a `.json` file in the `packs` folder next to the game. The list of hidden
built-ins is in `packs/hidden.json`. Git ignores the folder, so your packs stay on this computer: back it up, or copy it to
the same place on another computer to take your packs with you. Saving needs the game opened through the launcher
(http://localhost:8765).

## Controls

**Host (Mac keyboard)**

| Key | Action |
|---|---|
| Enter / Space | Start the game, skip to the next screen, or end the timer early |
| F | Full screen |
| Esc | Quit to the lobby (asks first) |
| D | In the lobby: show raw buzzer data (for troubleshooting) |

The 🔊 and ⤢ buttons in the bottom-right corner turn sound on and off and toggle full screen.

**Keyboard players** (when you don't have enough buzzers):

| Player | Red | Blue | Orange | Green | Yellow |
|---|---|---|---|---|---|
| Keyboard 1 | `1` | `2` | `3` | `4` | `5` |
| Keyboard 2 | `Q` | `W` | `E` | `R` | `T` |
| Keyboard 3 | `A` | `S` | `D` | `F` | `G` |
| Keyboard 4 | `Z` | `X` | `C` | `V` | `B` |

Keyboard players can join alongside both buzzer sets.

## Buzzers: connecting and pairing

- Each **wireless** set has its own USB receiver, which handles its four buzzers. For 8 players you need
  both receivers plugged in. Buzzers belong to their own receiver, so **keep each set's buzzers together**.
- **Check a buzzer is paired:** press any button on it. The receiver's light should flash.
- **Low batteries:** a buzzer's red button flashes rapidly, then switches off.

**Re-pairing a wireless set (SLEH-00096)**, for example if only some of a set's buzzers respond:

1. Unplug the *other* set's receiver, so buzzers can't pair with the wrong one. Keep the buzzers within about 2 m.
2. On **each** buzzer, hold the **POWER/LOCK** switch for 4 seconds until its blue light stays on.
3. Hold the **BIND** button on the side of the receiver. Its light comes on solid blue.
4. The receiver's light blinks once for each buzzer that connects.
5. Test each buzzer: a button press should flash both the buzzer's and the receiver's lights.

If you add a replacement buzzer, all four buzzers in that set must be paired again.

*These steps come from copies of Sony's Wireless Buzz! Buzzers manual on third-party manual websites.*

## Troubleshooting

| Problem | Fix |
|---|---|
| **Connect buzzers** lists nothing | Use Google Chrome, and open the game through the `.command` launcher (http://localhost:8765), not by double-clicking `index.html`. |
| The admin button or a recent change doesn't appear | Press **Cmd+Shift+R** (Windows: **Ctrl+Shift+R**) on the game tab. The launcher tells Chrome not to cache the game files, but a tab opened before that change may still use old ones. |
| Only some buzzers in a set work | Check batteries, check the buzzers aren't mixed between sets, then [re-pair the set](#buzzers-connecting-and-pairing). |
| Not sure a buzzer is reaching the Mac | In the lobby, press **D** and press its buttons: the raw data line should change. If it doesn't, the problem is pairing or batteries, not the game. |
| The wrong buzzer seems to be highlighted | Players join by pressing red, so it doesn't matter which set is "Set 1". |
| Windows: "Python is needed" or the window closes at once | Install Python from python.org with **Add python.exe to PATH** ticked, then run the `.bat` again. |
| "Port 8765 is already in use", or the game page shows a list of files | An old server is still running, perhaps from an old window or another copy of the game. Double-click **`Stop Sofa Showdown.command`** (Windows: **`Stop Sofa Showdown.bat`**), then start the game again. It only stops Python servers; if something else is using the port, it tells you and leaves it alone. |
| The question packs page says packs can't be saved | The game's server is an older one, from before the question packs page. Double-click **Stop Sofa Showdown**, then **Start Sofa Showdown**, and reload the page. |
| A song says "No clip on Apple Music" | Check the spelling of the title and artist against Apple Music, and try the artist's name without "feat." extras. Some songs just aren't on Apple Music in your country: the game skips those. |
| No pictures in a picture round | Check the internet connection: the built-in pictures come from Wikimedia Commons. Your own pictures need the game opened through the launcher (http://localhost:8765), and at least 4 different answers in the `pictures` folder. |
| No music in a music round | Check the internet connection, and the Mac's volume and 🔊 button. If Chrome says music is blocked, click anywhere on the game page once. |
| "Could not fetch online questions" | No internet, or Open Trivia DB is busy. The game falls back to the built-in questions automatically. |
| Want a clean start | On the admin page, click **Reset everything to defaults**. |

## Testing on a TV

The game is built to be read from the sofa on a 1080p or 4K TV.

- **Text grows with the screen.** Up to 1920×1080 the text is its normal size. On bigger screens it scales up, so a 4K TV shows the same layout as a 1080p TV, only sharper. You don't need to change any setting on the TV or computer.
- **Sofa-sized labels.** At 1080p, questions and answers are about 37px tall, player names 22px, scores 28px and the timer number 17px.
- **Tested at 1280×720, 1920×1080 and 3840×2160**, with 8 players, on every screen: lobby, round intro, question, reveal, Hit the Red, High Stakes, Described Badly, scoreboard, final scores and the Christmas theme. Nothing overflowed the screen at any size. All 1,080 built-in questions fit the High Stakes screens.
- If your computer is set to scale its display (for example 200% on a 4K TV), the game looks just like it does at 1080p.

**1080p (1920×1080)**

![Hit the Red at 1080p](docs/screenshots/tv-1080p-buzz.png)

![Scoreboard at 1080p](docs/screenshots/tv-1080p-scores.png)

**4K (3840×2160)**

![Hit the Red at 4K](docs/screenshots/tv-4k-buzz.jpg)

![Scoreboard at 4K](docs/screenshots/tv-4k-scores.jpg)

## Files

| File | What it is |
|---|---|
| `Start Sofa Showdown.command` | Mac launcher: starts the server and opens Chrome |
| `Start Sofa Showdown.bat` | Windows launcher: starts the server and opens Chrome or Edge |
| `Stop Sofa Showdown.command` / `Stop Sofa Showdown.bat` | Stop any Sofa Showdown servers left running (Mac / Windows) |
| `serve.py` | Local web server, which tells the browser not to cache the game files, saves your packs and opens the game on Windows |
| `index.html` | The game page and all its styling |
| `game.js` | Game engine: buzzers (WebHID), lights, lobby, rounds, scoring, sounds, themes |
| `admin.html` | The game admin page |
| `editor.html`, `editor.js` | The question packs page, for making your own packs |
| `packs/` | Your packs from the question packs page, one `.json` file each, and `hidden.json` (ignored by git) |
| `config.js` | Round types, default timers and points, presets, the round line-up, the pack formats and the Apple Music song search (shared by the game, admin page and question packs page) |
| `questions.js` | General question pack (base64-encoded, see [Editing the built-in packs](#editing-the-built-in-packs)) |
| `christmas-questions.js` | Christmas question pack (base64-encoded) |
| `music-songs.js` | Songs for the music rounds: title, artist, year (base64-encoded) |
| `described-badly.js` | Films and their bad descriptions for the Described Badly round (base64-encoded) |
| `pictures.js` | Pictures for the picture rounds: answer, group, Wikimedia Commons file (base64-encoded) |
| `pictures/` | Your own pictures for the picture rounds (ignored by git, apart from its README) |
| `tools/questions.py` | Decodes the packs into `questions-src/` for editing, and encodes them again |
| `tools/check_pictures.py` | Checks the picture list against Wikimedia Commons, and picks pictures for new entries |
| `docs/screenshots/` | Images used in this README |
