export default class WorkerQueue {
  constructor(maxConcurrentWorkers = 5) {
    this.maxConcurrentWorkers = maxConcurrentWorkers;
    this.activeWorkers = 0;
    this.queue = [];
  }

  addtask(task) {
    return new Promise((resolve, reject) => {
      this.queue.push({ task, resolve, reject });
      this.next();
    });
  }

  next() {
    if (
      this.activeWorkers >= this.maxConcurrentWorkers ||
      this.queue.length === 0
    ) {
      return;
    }

    this.activeWorkers++;
    const { task, resolve, reject } = this.queue.shift();
    
    console.log("🚀 [WorkerQueue] Processing task... ", task, resolve, reject, "🚀 task number:", this.activeWorkers);
    task()
      .then(resolve)
      .catch(reject)
      .finally(() => {
        this.activeWorkers--;
        this.next();
      });
  }
}

