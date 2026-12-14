import assert from 'node:assert/strict';
import test from 'node:test';
import { fitPenPose, penBounds, shade, type PenPose3D } from './pen3d';
import { pen3d, penMaterials } from './penModels3d';
import { PEN_MODELS } from './types';

const rest = (id: (typeof PEN_MODELS)[number]['id']): PenPose3D => {
  const pen = PEN_MODELS.find((model) => model.id === id)!;
  return { azimuth: pen.restAzimuthDeg, elevation: pen.restElevationDeg, lift: 0, scale: 1 };
};

test('every pen has a 3D model whose materials all exist', () => {
  const materials = penMaterials('cobalt');
  for (const { id } of PEN_MODELS) {
    const model = pen3d(id);
    assert.ok(model.bands.length > 3, id);
    for (const name of [...model.bands.map((band) => band.mat), model.nib?.mat, model.nib?.inlay?.mat, model.clip?.mat,
      model.cap?.mat, model.cap?.inset?.mat]) {
      if (name) assert.ok(materials[name], `${id} uses unknown material ${name}`);
    }
    for (let i = 1; i < model.bands.length; i++) assert.ok(model.bands[i].s0 >= model.bands[i - 1].s0, `${id} bands run tip to top`);
  }
});

test('a resting pen leans to the lower right of its nib and is foreshortened', () => {
  for (const { id } of PEN_MODELS) {
    const model = pen3d(id);
    const box = penBounds(model, rest(id));
    assert.ok(box.maxX > 90 && box.maxY > 70, `${id} reaches right and down`);
    assert.ok(box.minX > -16 && box.minY > -16, `${id} stays behind its nib`);
    assert.ok(Math.hypot(box.maxX, box.maxY) < model.length, `${id} looks shorter than it is`);
  }
});

test('the pen swings toward the writer, then shrinks, to stay within the space beside the nib', () => {
  for (const { id } of PEN_MODELS) {
    const model = pen3d(id);
    const pose = rest(id);
    assert.equal(fitPenPose(model, pose, 600), pose);
    const near = fitPenPose(model, pose, 60);
    assert.ok(penBounds(model, near).maxX <= 60.5, `${id} fits 60px`);
    assert.equal(near.scale, 1);
    assert.ok(near.azimuth > pose.azimuth && near.elevation >= pose.elevation);
    const tight = fitPenPose(model, pose, 3);
    assert.ok(tight.scale < 1 && tight.scale >= 0.3, `${id} shrinks, but never to nothing`);
    const upright = penBounds(model, { ...tight, scale: 1 }).maxX;
    assert.ok(penBounds(model, tight).maxX <= Math.max(3, upright * 0.3) + 0.5, `${id} fits 3px as far as it can`);
  }
});

test('the highlight sits where a surface mirrors the lamp toward the viewer', () => {
  const { lacquer, gold, titanium } = penMaterials('cobalt');
  const unit = (v: number[]) => v.map((value) => value / Math.hypot(...v)) as [number, number, number];
  const lamp = unit([0.1, -0.75, 0.65]);
  const mirroring = unit([lamp[0], lamp[1], lamp[2] + 1]);
  const sum = (colour: number[]) => colour[0] + colour[1] + colour[2];
  for (const material of [lacquer, gold, titanium]) {
    assert.ok(sum(shade(material, mirroring)) > sum(shade(material, [0, 0, 1])) + 90);
    assert.ok(sum(shade(material, mirroring)) > sum(shade(material, unit([-0.2, 0.9, 0.1]))) + 90);
  }
});
