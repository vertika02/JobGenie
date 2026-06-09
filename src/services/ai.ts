import axios from 'axios';
import { AtsReport } from '@/types/ats';

// Calls the LOCAL backend AI endpoint directly.
// Uses the same JWT token stored by the existing auth flow.
const LOCAL_API = 'http://localhost:5000/api';

export async function tailorResume(
  userProfileSummary: string,
  jobDescription: string
): Promise<string> {
  const token = localStorage.getItem('token');

  const response = await axios.post(
    `${LOCAL_API}/ai/tailor`,
    { userProfileSummary, jobDescription },
    {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    }
  );

  return response.data.data as string;
}

export async function getAtsScore(
  resumeText: string,
  jobDescription = ''
): Promise<AtsReport> {
  const token = localStorage.getItem('token');

  const response = await axios.post(
    `${LOCAL_API}/ai/ats-score`,
    { resumeText, jobDescription },
    {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    }
  );

  return response.data.data as AtsReport;
}
