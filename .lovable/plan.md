

## Add Animated Shader Background to Hero Section

### Dependencies to Install
- `three` (version `>=0.133`)
- `@react-three/fiber` (version `^8.18`)

### New File: `src/components/HeroBackground.tsx`

A standalone, reusable WebGL shader background component with these exact specifications:

- Starts with `"use client";`
- Wrapper div: `<div aria-hidden="true" className="absolute inset-0 z-0 pointer-events-none select-none">`
- Canvas configured with orthographic camera, `dpr={[1, 2]}`, `gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}`, `style={{ background: "transparent" }}`
- Contains only the `ShaderPlane` internal component and the two GLSL shader strings (unchanged from the provided code)
- Uniforms: `u_time` (half-speed elapsed time), `u_resolution` (viewport vec3)
- No text, buttons, layout containers, margins, padding, or z-index other than z-0
- Export default `HeroBackground`

### Modify: `src/components/HeroSection.tsx`

- Import `HeroBackground`
- Change `<section>` className to include `relative overflow-hidden` (currently has no `relative` or `overflow-hidden`)
- Add `<HeroBackground />` as first child inside `<section>`
- Wrap existing content (heading div, MultiStepForm, subtitle paragraph) in `<div className="relative z-10">`

### What Will NOT Change
- Shader logic (used as-is from provided code)
- Database, edge functions, secrets, env vars, RLS
- No other files modified

