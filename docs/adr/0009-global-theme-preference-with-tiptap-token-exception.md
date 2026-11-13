# Use one global theme preference with a TipTap token exception

The Public UI surface and Admin UI surface share one global `Theme preference` with `Light` and `Dark` modes. Without a saved preference, the application resolves the device preference on initialization. The header toggle switches between Light and Dark and persists an explicit selection; System is not a selectable or persisted mode. TipTap specialized controls follow the active mode but keep their own editor token system.

This preserves one predictable theme across the application while allowing TipTap's editor-owned primitives to retain their specialized styling vocabulary.

This supersedes the earlier three-state selector decision, as recorded in [issue #16](https://github.com/Lelieur/Portfolio/issues/16#issuecomment-5060369081).
