// The sheet has only a profile. Its ear, fur and cheek also form each half of the two missing views.
// Keep the markings on the skull while the eyes and muzzle travel further around it.
export function turnedHead(g: CanvasRenderingContext2D, art: CanvasImageSource, facing: number, blink: boolean) {
  const back = facing < 0, offset = (1 - Math.abs(facing)) * (back ? -14 : 16);
  for (const sign of [-1, 1]) {
    g.save(); g.scale(sign, 1);
    g.drawImage(art, 2, 2, 92, 170, -23, -41.9, 23.2, 42.5);
    g.restore();
  }
  if (back) {
    const fur = g.createRadialGradient(-7, -27, 4, 0, -19, 20);
    fur.addColorStop(0, "#544941"); fur.addColorStop(.8, "#423934"); fur.addColorStop(1, "rgba(57,49,42,0)");
    g.fillStyle = fur;
    g.beginPath(); g.ellipse(0, -19, 21, 17, 0, 0, 2 * Math.PI); g.fill();
  }
  const stripe = g.createLinearGradient(0, -38, 0, back ? -1 : -9);
  stripe.addColorStop(0, "#f9eee2"); stripe.addColorStop(.64, "#fff8ef"); stripe.addColorStop(.85, "rgba(248,232,212,0)");
  g.save(); g.translate(offset * .68, 0);
  g.fillStyle = stripe;
  g.beginPath(); g.moveTo(-4, -35.6);
  if (back) {
    g.bezierCurveTo(-5.4, -26, -5, -12, -1, -6);
    g.quadraticCurveTo(0, -4, 1, -6);
    g.bezierCurveTo(5, -12, 5.4, -26, 4, -35.6);
  } else {
    g.bezierCurveTo(-3, -30, -3, -19, -8, -15);
    g.quadraticCurveTo(0, -13, 8, -15);
    g.bezierCurveTo(3, -19, 3, -30, 4, -35.6);
  }
  g.quadraticCurveTo(0, -37, -4, -35.6); g.fill();
  g.restore();
  if (back) return;

  function oval(x: number, y: number, w: number, h: number, fill: string | CanvasGradient) {
    g.beginPath(); g.ellipse(x, y, w, h, 0, 0, Math.PI * 2); g.fillStyle = fill; g.fill();
  }
  g.save(); g.translate(offset, 0);
  g.lineCap = "round";
  for (const s of [-1, 1]) {
    g.save(); g.scale(s, 1);
    g.lineWidth = .92; g.strokeStyle = "#2f2522";
    g.beginPath(); g.moveTo(6, -24); g.quadraticCurveTo(8.7, -26.6, 11.6, -24.4); g.stroke();
    if (blink) {
      g.beginPath(); g.moveTo(6, -19); g.quadraticCurveTo(8.5, -21.4, 11, -19); g.stroke();
    } else {
      oval(8.6, -20.1, 2.86, 2.45, "#fff8ef");
      oval(8.2, -20.1, 2.21, 2.4, "#6c4127");
      oval(8, -20.45, 1.75, 2.1, "#24170e");
      oval(8 - s * .55, -21.25, .6, .63, "#fff");
    }
    g.restore();
  }
  g.translate(offset * .7, 0);
  const muzzle = g.createRadialGradient(0, -16, 1, 0, -13, 12);
  muzzle.addColorStop(0, "#fffaf2"); muzzle.addColorStop(1, "rgba(251,238,216,0)");
  oval(0, -13, 12, 9, muzzle);
  g.strokeStyle = "#886450"; g.lineWidth = .58;
  g.beginPath(); g.moveTo(-5.4, -11.2); g.bezierCurveTo(-3, -8.55, 3, -8.55, 5.4, -11.2); g.stroke();
  g.drawImage(art, 162, 104, 28, 23, -3.5, -18.2, 7, 5.75);
  g.restore();
}
