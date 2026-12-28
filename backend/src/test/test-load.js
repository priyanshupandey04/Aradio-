import { performance } from "perf_hooks";

// 120+ unique search terms to test a massive stampede without hitting cache collisions
const massiveQueries = [
  "tum hi ho", "kesariya", "believer", "shape of you", "raataan lambiyan",
  "apna bana le", "levitating", "stay", "blinding lights", "bad guy",
  "perfect", "despacito", "senorita", "love me like you do", "faded",
  "closer", "mockingbird", "srivalli", "channa mereya", "unki hi ban'ni",
  "aaj se teri", "dil bechara", "tujhe kitna chahne lage", "tum mile",
  "phir le aya dil", "tum jo aaye", "humdard", "kaise hua", "meri aashiqui",
  "teri mitti", "pachtaoge", "shayarana", "dil diya gallan", "humsafar",
  "tum se hi", "raabta", "sun saathiya", "jeene laga hoon", "main phir bhi tumko chahunga",
  "dil se", "rang de basanti", "jai ho", "kun faya kun", "maula mere",
  "honey singh", "badshah", "neha kakkar", "arijit singh", "shreya ghosal", "atif aslam",
  "jubin nautiyal", "darshan raval", "guru randhawa", "diljit dosanjh", "kk",
  "mohit chauhan", "sonu nigam", "shaan", "udit narayan", "kumar sanu",
  "alka yagnik", "lata mangeshkar", "kishore kumar", "a R rahman", "pritam",
  "vishal shekhar", "shankar ehsaan loy", "anirudh ravichander", "yuvan shankar raja", "devi sri prasad",
  "thaman s", "gv prakash", "sachin jigar", "mithoon", "rochak kohli",
  "tanishk bagchi", "bpraak", "jassi gill", "darshan", "harrdy sandhu",
  "guru", "millind gaba", "tony kakkar", "king", "aproach",
  "seedhe maut", "divine", "raftaar", "emiway bantai", "krishna",
  "mc stan", "talhah yunus", "jj 47", "faris shafi", "young stunners",
  "anuv jain", "prateek kuhad", "jalRaj", "bayaan", "local train",
  "agnee", "parvaaz", "yellow diary", "string", "euphoria",
  "indian ocean", "silk route", "kk songs", "atif hits", "arijit romantic",
  "lofi songs", "slowed reverb", "bollywood mashup", "punjabi party", "haryanvi dj"
];

const endpoints = ["song", "albums", "searchSuggestions"];

async function hitEndpoint(query, reqId) {
  const randomEndpoint = endpoints[Math.floor(Math.random() * endpoints.length)];
  const url = `http://localhost:5000/api/v1/search/${randomEndpoint}?q=${encodeURIComponent(query)}&token=`;

  const start = performance.now();
  try {
    const response = await fetch(url);
    const duration = (performance.now() - start).toFixed(2);
    
    // Check if YouTube or server threw an error code (like 429, 500, etc.)
    if (!response.ok) {
      console.log(`[Req #${reqId}] ⚠️ HTTP Error: ${response.status} | Type: [${randomEndpoint}] | Query: "${query}" | Time: ${duration}ms`);
      return { status: "FAILED", statusCode: response.status, duration: parseFloat(duration) };
    }

    const data = await response.json();
    console.log(`[Req #${reqId}] ✅ SUCCESS | Type: [${randomEndpoint}] | Query: "${query}" | Time: ${duration}ms`);
    return { status: "SUCCESS", statusCode: 200, duration: parseFloat(duration) };

  } catch (error) {
    const duration = (performance.now() - start).toFixed(2);
    console.log(`[Req #${reqId}] ❌ NETWORK FAIL | Query: "${query}" | Time: ${duration}ms | Error: ${error.message}`);
    return { status: "NETWORK_ERROR", error: error.message, duration: parseFloat(duration) };
  }
}

async function runMassiveTest() {
  const totalRequests = 120; // 120 requests ek sath marenge!
  console.log(`🚀 Starting Massive Spike Test: Firing ${totalRequests} unique requests at the exact same millisecond...\n`);
  
  const promises = [];
  const overallStart = performance.now();

  for (let i = 0; i < totalRequests; i++) {
    // Loop through the array (picks queries sequentially or loops back if totalRequests > array length)
    const query = massiveQueries[i % massiveQueries.length] + (i >= massiveQueries.length ? ` ${i}` : "");
    promises.push(hitEndpoint(query, i + 1));
  }

  // Wait for all requests to finish
  const results = await Promise.all(promises);

  const overallDuration = (performance.now() - overallStart).toFixed(2);

  // Calculate statistics
  const successes = results.filter(r => r.status === "SUCCESS").length;
  const failures = results.filter(r => r.status !== "SUCCESS").length;
  const avgTime = (results.reduce((acc, r) => acc + r.duration, 0) / results.length).toFixed(2);

  console.log(`\n========================================`);
  console.log(`📊 MASSIVE TEST SUMMARY REPORT`);
  console.log(`========================================`);
  console.log(`✨ Total Requests Fired : ${totalRequests}`);
  console.log(`✅ Successful Requests  : ${successes}`);
  console.log(`❌ Failed/Error Requests : ${failures}`);
  console.log(`⏱️ Total Time Taken     : ${overallDuration} ms`);
  console.log(`📈 Average Response Time : ${avgTime} ms per request`);
  console.log(`========================================`);
}

runMassiveTest();