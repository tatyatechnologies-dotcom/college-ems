/*! Rollcall visual effects bundle. Includes:
 * ShaderGradient (github.com/ruucm/shadergradient), MIT License, (c) ruucm and stone-skipper.
 * react-three-fiber (github.com/pmndrs/react-three-fiber), MIT License, Copyright (c) 2019-2025 Poimandres.
 * liquid-glass-react (github.com/rdev/liquid-glass-react), MIT License, Copyright 2025 Max Rovensky.
 * MIT License: Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
 * documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom
 * the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice
 * shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF
 * ANY KIND, EXPRESS OR IMPLIED.
 */
/* window.RollcallGradient:
   mount(el, {preset}) -> stop   ShaderGradient (MIT) on react-three-fiber (MIT). "3d" light, so nothing is fetched.
   glass(container, node) -> stop   moves `node` inside a liquid-glass-react (MIT) panel centred in `container`.
   logo(el) -> stop | null          liquid-metal graduation cap, WebGL2 port of paper-design/liquid-logo (PolyForm Shield 1.0.0). */
import React, { useLayoutEffect, useRef } from 'react';
import LiquidGlass from 'liquid-glass-react';
import { mountLogo } from './logo.js';
import { createRoot } from 'react-dom/client';
import { ShaderGradientCanvas, ShaderGradient } from '@shadergradient/react';

const PRESETS = {
  // Cool Apple-like blues and violets for the sign-in screen.
  login: { type: 'waterPlane', uSpeed: 0.18, uStrength: 2.2, uDensity: 1.4, uFrequency: 5.5, cDistance: 1.9, cPolarAngle: 90, cAzimuthAngle: 180, positionX: 0, positionY: 0, positionZ: 0, rotationX: 50, rotationY: 0, rotationZ: -60, color1: '#cfe6d6', color2: '#4f9468', color3: '#f4f8f4', brightness: 1.2, grain: 'off' },
  // Calmer band for the dashboard header.
  hero: { type: 'plane', uSpeed: 0.12, uStrength: 2.4, uDensity: 1.2, uFrequency: 5.5, cDistance: 2.4, cPolarAngle: 90, cAzimuthAngle: 180, positionX: -0.3, positionY: 0, positionZ: 0, rotationX: 0, rotationY: 10, rotationZ: 50, color1: '#1f6b3a', color2: '#7cc49a', color3: '#d9efe0', brightness: 1.15, grain: 'off' },
};

function webgl() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }

window.RollcallGradient = {
  supported: webgl(),
  mount(el, opts = {}) {
    if (!this.supported || !el) return () => {};
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const props = { ...PRESETS[opts.preset || 'hero'], ...opts.props, control: 'props', lightType: '3d', animate: still ? 'off' : 'on' };
    const root = createRoot(el);
    root.render(
      <ShaderGradientCanvas style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} pixelDensity={Math.min(1.5, window.devicePixelRatio || 1)} fov={45} lazyLoad={false} powerPreference="low-power">
        <ShaderGradient {...props} />
      </ShaderGradientCanvas>
    );
    return () => root.unmount();
  },
  glass(container, node, opts = {}) {
    if (!container || !node) return () => {};
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const host = document.createElement('div'); host.className = 'lg-host'; container.appendChild(host);
    const box = { current: container };
    const focused = node.contains(document.activeElement) ? document.activeElement : null;
    function Panel() {
      const slot = useRef(null);
      useLayoutEffect(() => {
        slot.current.appendChild(node);
        if (focused && focused.isConnected) focused.focus({ preventScroll: true });
        // liquid-glass measures itself on window resize only, so tell it when the content changes size.
        const ro = new ResizeObserver(() => dispatchEvent(new Event('resize'))); ro.observe(node);
        requestAnimationFrame(() => dispatchEvent(new Event('resize')));
        return () => ro.disconnect();
      }, []);
      return (
        <LiquidGlass mouseContainer={box} style={{ position: 'absolute', top: '50%', left: '50%' }} cornerRadius={opts.radius || 26} padding="0"
          displacementScale={40} blurAmount={0.06} saturation={150} aberrationIntensity={1.5} elasticity={still ? 0 : 0.08} mode="standard">
          <div ref={slot} className="lg-slot" />
        </LiquidGlass>
      );
    }
    const root = createRoot(host); root.render(<Panel />);
    return () => { if (host.parentNode) host.parentNode.insertBefore(node, host); root.unmount(); host.remove(); };
  },
  logo(el, opts) { try { return el ? mountLogo(el, opts) : null; } catch (e) { return null; } },
};
