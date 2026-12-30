"""The three melodies of the score. Every cue quotes its project's melody from here.

STORY, 8 notes: C F A G F# G D C. A cheeky climb, a wrong note that is put right, a leap that sighs back down.
SEVENTYFIVE, 8 notes: A E D C B C A G#. A leap up, a sneaking walk down, and a last note that wants an answer.
DAKSHA, 8 notes: D G A D C A G E. It has no third, so it can be lonely, bright or dark without changing a note. The
missing third (F#) is only heard in the big moments of daksha-wonder and as the last note of daksha-farewell.
"""
STORY = 'C4:.5. F4:.5. A4:1 G4:.5. F#4:.5. G4:.5. D5:.5~ C5:1.5'

SEVENTYFIVE = 'A3:.5. E4:1 D4:.5. C4:.5. B3:.5. C4:.5. A3:.5.> | G#3:1.5'
SEVENTYFIVE_UP = 'B3:.5. F4:1 E4:.5. D4:.5. C4:.5. D4:.5. B3:.5.> | A3:1.5'
SEVENTYFIVE_SLOW = 'E4:2~ D4:.5~ C4:.5~ B3:.5~ C4:.5~ | A3:2~ G#3:2'

# four bars of 3/4 each: the question, the same with a higher reach, the climb, the way home
DAKSHA_A = 'D4:1~ G4:1~ A4:1~ | D5:3 | C5:1~ A4:1~ G4:1~ | E4:3'
DAKSHA_B = 'D4:1~ G4:1~ A4:1~ | E5:2~ D5:1 | C5:1~ A4:1~ C5:1~ | D5:3'
DAKSHA_C = 'A4:1~ D5:1~ E5:1~ | A5:3 | G5:1~ E5:1~ D5:1~ | B4:3'
DAKSHA_C_DARK = 'A4:1~ D5:1~ E5:1~ | A5:3 | G5:1~ E5:1~ D5:1~ | C5:3'
DAKSHA_D = 'D5:1~ E5:1~ G5:1~ | A5:2~ G5:1 | F#5:1.5~ E5:.5~ D5:.5~ E5:.5~ | D5:3'

# ---- the five melodies of the told stories (story-mischief to story-romance) ----
# MISCHIEF: D F A G# A F D C#. Up on tiptoe, one wrong note, quickly down again. Swung.
MISCHIEF = 'D4:2/3. F4:1/3. A4:1. r:2/3 G#4:1/3. A4:1. | F4:2/3. D4:1/3. C#4:1. r:2'
MISCHIEF_UP = 'D4:2/3. G4:1/3. Bb4:1. r:2/3 A4:1/3. Bb4:1. | G4:2/3. E4:1/3. C#4:1. r:2'
MISCHIEF_WARM = 'F4:1~ A4:.5~ C5:2.5~ | B4:.5~ C5:1.5~ A4:1~ F4:1'

# NIGHT: B A B G, B A D A. It starts late in the bar, like somebody who does not want to wake the others.
NIGHT = 'r:1 B4:1 A4:.5 B4:1.5 | G4:3 r:1 | r:1 B4:1 A4:.5 D5:1.5 | A4:3 r:1'

# FESTIVE: D G B A G B, D B G. A jump up and a turn, answered one step lower (F A C) and at home again.
FESTIVE_A = 'D4:2/3 G4:1/3 B4:1 A4:2/3 G4:1/3 B4:1 | D5:2/3 B4:1/3 G4:1 r:2'
FESTIVE_B = 'C4:2/3 F4:1/3 A4:1 G4:2/3 F4:1/3 A4:1 | B4:2/3 A4:1/3 G4:1 r:2'
FESTIVE_C = 'D5:2/3 E5:1/3 D5:1 B4:2/3 D5:1/3 B4:1 | C5:2/3 E5:1/3 G5:1 E5:2/3 C5:1/3 A4:1'
FESTIVE_D = 'A4:2/3 B4:1/3 C5:1 A4:2/3 F#4:1/3 D4:1'

# HURRY: G C D Eb D C, D G. Five quick steps, a look back, and on. In E flat it becomes the gentle answer.
HURRY = 'r:.5 G4:.5. C5:.5. D5:.5. Eb5:1. D5:.5. C5:.5. | D5:1. G4:1. r:2'

# ROMANCE: F# E D A F#, G F# E B A. Three steps down and a shy look up; every line has the same rhythm.
ROMANCE_A = 'F#4:1.5 E4:.5 D4:1 A4:1 | F#4:3 r:1 | G4:1.5 F#4:.5 E4:1 B4:1 | A4:3 r:1'
ROMANCE_B = 'F#4:1.5 G4:.5 A4:1 D5:1 | B4:1.5 A4:.5 G4:2 | E4:1.5 F#4:.5 G4:1 C#4:1 | D4:3 r:1'
