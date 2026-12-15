import type { BrowserCommand, TestProject } from 'vitest/node';
import type { AppSupport } from '../probes.ts';

const checked = new WeakSet<TestProject>();

export const firstTestFile: BrowserCommand<[], boolean> = ({ project }) => {
  if (checked.has(project)) return false;
  checked.add(project);
  return true;
};

// Vitest isolates each file in a frame. The first frame probes the app for the whole project.
const projects = new WeakMap<TestProject, PromiseWithResolvers<AppSupport>>();

export const appSupport: BrowserCommand<[support?: AppSupport], AppSupport | undefined> = (
  { project },
  support,
) => {
  const result = projects.get(project);
  if (!result) {
    projects.set(project, Promise.withResolvers<AppSupport>());
    return;
  }
  if (support) result.resolve(support);
  return result.promise;
};

// A failed HTTP import puts Vite's error overlay in every test frame.
export const compileProbe: BrowserCommand<[file: string]> = async ({ project }, file) => {
  await project.vite.environments.client.transformRequest(file);
};
