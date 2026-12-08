
## 2026-12-09: Round buttons came out oval on the iPad (iOS 12)
- Desktop Chrome showed perfect circles; the real iPad did not. iOS 12 applies native button styling and default padding, and old WebKit lets flex items grow to fit their content.
- Rule: every `button` gets `-webkit-appearance: none`. Round buttons inside flex rows get `padding: 0`, `flex: none`, fixed min/max width, and flex centring.
- Rule: judge layout on the real device (QuickTime mirror), not only in the desktop preview.
