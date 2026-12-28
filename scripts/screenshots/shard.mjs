// SHARD=2/4: this process takes one capture, or one live test, in four, starting with the second (the workflows run one
// process per CPU). Without SHARD, all of them.
const [index, count] = (process.env.SHARD || "1/1").split("/").map(Number);
let turn = 0;

// To ask once per capture, in the same order in every process: whether it is this process's to do.
export const mine = () => turn++ % count === index - 1;
