import app from './src/app.js';
import dotenv from 'dotenv';
import { getYouTubeClient } from './src/config/youtube.js';

dotenv.config();

const PORT = process.env.PORT || 5000;

app.listen(PORT, async() => {
  await getYouTubeClient();
  
  console.log(`🚀 Server running in ${process.env.NODE_ENV || 'development.'} mode on http://localhost:${PORT} \n --------------------------------------------------------------------------------------------------------------------------------------------------- \n\n\n\n`);
});