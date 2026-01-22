import { NextRequest, NextResponse } from 'next/server';

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const audioFile = formData.get('audio') as File;
    const jobContext = formData.get('context') as string || '';

    if (!audioFile) {
      return NextResponse.json({ error: 'No audio file provided' }, { status: 400 });
    }

    if (!OPENAI_API_KEY) {
      return NextResponse.json({ error: 'OpenAI API key not configured' }, { status: 500 });
    }

    // Step 1: Transcribe audio using Whisper
    console.log('Transcribing audio...');
    const transcriptFormData = new FormData();
    transcriptFormData.append('file', audioFile);
    transcriptFormData.append('model', 'whisper-1');
    transcriptFormData.append('language', 'en');

    const transcriptionResponse = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
      },
      body: transcriptFormData,
    });

    if (!transcriptionResponse.ok) {
      const error = await transcriptionResponse.text();
      console.error('Transcription error:', error);
      return NextResponse.json({ error: 'Failed to transcribe audio' }, { status: 500 });
    }

    const transcriptionData = await transcriptionResponse.json();
    const transcript = transcriptionData.text;
    console.log('Transcription complete:', transcript.substring(0, 100) + '...');

    // Step 2: Analyze transcript using GPT-4
    console.log('Analyzing transcript...');
    const analysisPrompt = `You are an expert junk removal business coach. Analyze this post-job recording from a crew member and provide helpful feedback.

${jobContext ? `JOB CONTEXT:\n${jobContext}\n\n` : ''}TRANSCRIPT OF CREW MEMBER'S POST-JOB RECORDING:
"${transcript}"

Provide your analysis in the following JSON format:
{
  "summary": "Brief 2-3 sentence summary of what happened on this job",
  "highlights": ["List of 2-3 things that went well"],
  "improvements": ["List of 2-3 areas for improvement or things to do differently next time"],
  "tips": ["2-3 specific, actionable tips for future similar jobs"],
  "customerInteraction": "Brief note on customer interaction quality (if mentioned)",
  "safetyNotes": "Any safety observations or concerns (if applicable)",
  "score": 7,
  "scoreReason": "Brief explanation of the score (1-10 scale)"
}

Focus on being constructive and helpful. If the recording mentions specific challenges, address them directly. Score should reflect overall job execution (1=poor, 5=average, 10=excellent).`;

    const analysisResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful junk removal business coach. Always respond with valid JSON only, no markdown formatting.'
          },
          {
            role: 'user',
            content: analysisPrompt
          }
        ],
        temperature: 0.7,
        max_tokens: 1000,
      }),
    });

    if (!analysisResponse.ok) {
      const error = await analysisResponse.text();
      console.error('Analysis error:', error);
      return NextResponse.json({ 
        transcript,
        error: 'Failed to analyze transcript, but transcription succeeded' 
      }, { status: 200 });
    }

    const analysisData = await analysisResponse.json();
    const analysisText = analysisData.choices[0]?.message?.content || '{}';
    
    // Parse the JSON response
    let analysis;
    try {
      // Remove any markdown code blocks if present
      const cleanJson = analysisText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      analysis = JSON.parse(cleanJson);
    } catch (parseError) {
      console.error('Failed to parse analysis JSON:', parseError);
      analysis = {
        summary: analysisText,
        highlights: [],
        improvements: [],
        tips: [],
        score: 5,
        scoreReason: 'Unable to fully analyze recording'
      };
    }

    return NextResponse.json({
      success: true,
      transcript,
      analysis,
    });

  } catch (error) {
    console.error('Error processing recording:', error);
    return NextResponse.json({ 
      error: error instanceof Error ? error.message : 'Failed to process recording' 
    }, { status: 500 });
  }
}

// Route segment config for App Router
export const runtime = 'nodejs';
export const maxDuration = 60; // Allow up to 60 seconds for audio processing

