import * as fs from 'fs';
import { createStateMachineDocuments } from './stateMachineDocuments';

for (const { filename, content } of createStateMachineDocuments()) {
  fs.writeFileSync(filename, content);
}
