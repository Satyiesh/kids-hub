
## 2026-12-09: Round buttons came out oval on the iPad (iOS 12)
- Desktop Chrome showed perfect circles; the real iPad did not. iOS 12 applies native button styling and default padding, and old WebKit lets flex items grow to fit their content.
- Rule: every `button` gets `-webkit-appearance: none`. Round buttons inside flex rows get `padding: 0`, `flex: none`, fixed min/max width, and flex centring.
- Rule: judge layout on the real device (QuickTime mirror), not only in the desktop preview.

## 2026-12-09: "No sound on the iPad" was the QuickTime mirror
- While QuickTime mirrors an iPad (camera source = iPad), the iPad's audio goes to the Mac, and QuickTime's volume slider starts at zero. The iPad speaker goes silent: voice, piano and pops alike.
- Rule: when all sound stops at once during a mirrored test, check the QuickTime volume / cable first, before touching audio code.
