// The full story behind each project card. Written from Abdul's own descriptions and résumé.
export const PROJECTS = {
  incident: {
    title: 'Incident video agent', where: 'Valere', when: '2025 to now',
    video: 'assets/demo/incident.mp4', poster: 'assets/thumbs/incident.webp', videoLabel: 'How the incident video agent works, step by step',
    lede: 'An AI agent that turns raw incident footage into a finished video story, ready to upload to YouTube.',
    sections: [
      ['The problem', 'A single police incident is recorded from many angles: officers’ body cams, helicopter and drone cameras, CCTV and the phones of people standing nearby. Turning hours of that footage into one clear story is slow, manual editing work.'],
      ['What it does', [
        'Takes in every source for an incident and lines the footage up on one timeline.',
        'Finds and timestamps the key moments, the part I contribute to at Valere.',
        'Writes the narrative, title and description, for example a corrupt officer being arrested by his own lieutenant.',
        'Cuts the best clips into a finished, YouTube style video that can be uploaded straight away.',
      ]],
    ],
    stack: ['AI agents', 'Video analytics', 'Multimodal AI', 'Automated editing'],
  },
  forensic: {
    title: 'Forensic reports', where: 'AskGalore', when: '2024 to 2025',
    video: 'assets/demo/forensic.mp4', poster: 'assets/thumbs/forensic.webp', videoLabel: 'How Forensic reports works, step by step',
    lede: 'A RAG tool that turns the evidence from an incident into a report a lawyer can submit to the district court.',
    sections: [
      ['The problem', 'Picture someone slipping on a wet floor in a store, or falling on a staircase that was not built or maintained properly. To build the case, lawyers need every photo, document, medical record and measurement tied to the exact building code of the place where it happened. Done by hand, that took 5 to 6 hours and 3 to 4 reviewers per report.'],
      ['How it works', [
        'Reads the photos, documents, medical records and measurements for the case.',
        'Works out where the incident happened and researches that city or county’s code online, such as stair height codes in New York or snow safety standards.',
        'Compares the two. For example, a stair riser measured at 14.5 where the local code asks for 20.',
        'Writes a complete, court submissible report for the lawyer.',
      ]],
      ['Results', 'Manual analysis fell by over <b>85%</b>, from 5 to 6 hours to under one. Human effort fell by <b>70%</b>, from 3 to 4 reviewers to one.'],
    ],
    stack: ['RAG', 'LLMs', 'Multimodal', 'Web research'],
  },
  photo3d: {
    title: 'Photo to 3D', where: 'AskGalore', when: '2024 to 2025',
    video: 'assets/demo/photo3d.mp4', poster: 'assets/thumbs/photo3d.webp', videoLabel: 'How Photo to 3D works, step by step',
    lede: 'One photo in, a game ready 3D version of you out, wearing the clothes you had on.',
    sections: [
      ['What it does', [
        'The user takes a photo of themselves.',
        'Models identify the clothes they were wearing at that moment.',
        'It builds a properly textured 3D mesh with correct geometry.',
        'It also produces a low poly mesh that can be added to games for a more immersive experience.',
      ]],
      ['My part', 'I led a cross functional team of 7+ people across time zones, building high fidelity AI models for 3D generation inside a microservices architecture. I also designed an NLP model that filters SQL database queries, lifting retrieval accuracy to 78%, and set up a SQL environment that cut ETL time by 25%.'],
      ['Results', '<b>90%</b> accuracy, and <b>75%</b> less processing time through optimised texture mapping, on a framework powered by 63% custom datasets.'],
    ],
    stack: ['3D generation', 'Texture mapping', 'Microservices', 'Team lead'],
  },
  hockey: {
    title: 'Ice hockey analytics', where: 'Valere', when: '2025 to now',
    video: 'assets/demo/hockey.mp4', poster: 'assets/thumbs/hockey.webp', videoLabel: 'How Ice hockey analytics works, step by step',
    lede: 'Upload a game, and see how you played and what you could have done better.',
    sections: [
      ['How it works', [
        '<b>Players:</b> YOLOv8 medium detects every skater and YOLOv8 segmentation outlines each one.',
        '<b>Puck:</b> the puck is tiny and fast, so it has its own YOLOv8 model with an extra P2 head for small objects, run on overlapping slices with SAHI.',
        '<b>Jersey numbers:</b> a text detector finds each number and PARSeq, with other recognition models, reads it.',
        '<b>Hidden puck:</b> when the boards or players hide it, body orientation models estimate where the puck really is from how the players are facing.',
        '<b>Rink:</b> a model detects the rink markers, and a homography maps every player and the puck onto a top down rink. It works from most camera angles.',
      ]],
      ['Why it matters', 'Coaches and players can see clearly what happened in a play, and what should have happened.'],
    ],
    stack: ['YOLOv8', 'YOLOv8 segmentation', 'SAHI', 'PARSeq', 'Homography'],
  },
  sizemeup: {
    title: 'SizeMeUp', where: 'Side project', when: '2023 to 2024',
    video: 'assets/demo/sizemeup.mp4', poster: 'assets/thumbs/sizemeup.webp', videoLabel: 'How SizeMeUp works, step by step',
    lede: 'Upload a photo and get a precise 3D body mesh, so you can see how clothes would look on you.',
    sections: [
      ['How it works', [
        'Starts from a single 2D photo.',
        'PIFuHD reconstructs a high resolution 3D body.',
        'The Blender Python API automates the mesh workflow.',
        'You see how you would look wearing the same clothes in real life, useful for custom tailoring and online shopping.',
      ]],
      ['Focus', 'Computational efficiency and scalability, so it could plug into e commerce platforms.'],
    ],
    stack: ['PIFuHD', 'Blender Python API', 'Python'],
    repo: 'https://github.com/Abdul-2002/AI_Tailor',
  },
  livescribble: {
    title: 'LiveScribble', where: 'Side project', when: '2023',
    video: 'assets/demo/livescribble.mp4', poster: 'assets/thumbs/livescribble.webp', videoLabel: 'How LiveScribble works, step by step',
    lede: 'Augmented reality drawing: write and draw on the live camera feed with just your hand.',
    sections: [
      ['How it works', [
        'Opens the camera and tracks your hand in real time with MediaPipe.',
        'One finger selects a tool from the bar at the top: line, circle, free draw or eraser.',
        'Two fingers draw with it, rendered live with OpenCV. It supports 10+ gestures.',
      ]],
      ['Results', 'Used in classrooms, where engagement went up by <b>25%</b>, based on user feedback.'],
    ],
    stack: ['MediaPipe', 'OpenCV', 'Python'],
    repo: 'https://github.com/Abdul-2002/LiveScribble-',
  },
  greenshield: {
    title: 'GreenShield', where: 'College project', when: '2023',
    video: 'assets/demo/greenshield.mp4', poster: 'assets/thumbs/greenshield.webp', videoLabel: 'How GreenShield works, step by step',
    lede: 'Upload a photo of a plant and find out which disease it has and how to treat it.',
    sections: [
      ['How it works', [
        'The user uploads a photo of the plant.',
        'A CNN and RNN model, trained on PlantVillage, recognises the disease.',
        'It returns the disease and how it can be treated.',
      ]],
      ['My part', 'I built the backend.'],
      ['Results', '<b>89.62%</b> validation accuracy.'],
    ],
    stack: ['CNN', 'RNN', 'Python'],
  },
  biolock: {
    title: 'BioLock', where: 'Side project', when: '2021',
    video: 'assets/demo/biolock.mp4', poster: 'assets/thumbs/biolock.webp', videoLabel: 'How BioLock works, step by step',
    lede: 'Real time face recognition that enrols a person from a few photos and recognises them live.',
    sections: [
      ['How it works', [
        'Enrols a person from just a few photos.',
        'Stores many users at once.',
        'Recognises them live from the camera.',
      ]],
    ],
    stack: ['OpenCV', 'NumPy', 'Tkinter'],
  },
};
