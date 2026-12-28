import type {FlowScenario} from './types';

export const caseChat: FlowScenario = {
  title: 'A connection server dies, and no message is lost or doubled',
  objective:
    'Explain how the number of a message protects Ben from a loss, and how the send ID protects him from a double.',
  simplified:
    'Two phones and two of the 60 connection servers are drawn. The three copies of the log and the push service are left out.',
  width: 360,
  height: 310,
  nodes: [
    {id: 'ana', name: 'Ana', x: 56, y: 42},
    {id: 'ben', name: 'Ben', x: 304, y: 42},
    {id: 'g7', name: 'G7', x: 110, y: 150},
    {id: 'g12', name: 'G12', x: 250, y: 150},
    {id: 'chat', name: 'Chat', x: 110, y: 264},
    {id: 'log', name: 'Log', x: 250, y: 264},
  ],
  steps: [
    {
      title: 'Ana sends a message through G7',
      text: 'G7 and G12 hold 100,000 connections each. Ana and Ben are both on G7, and Ben has everything up to number 57. The phone of Ana saves her message, gives it the send ID a81f, and sends it.',
      nodes: {
        ana: {look: 'client', detail: 'sending'},
        ben: {look: 'client', detail: 'has 57'},
        g7: {look: 'server', detail: '100,000'},
        g12: {look: 'server', detail: '100,000'},
        chat: {look: 'server', detail: 'numbers'},
        log: {look: 'server', detail: 'up to 57'},
      },
      messages: [{from: 'ana', to: 'g7', label: 'send a81f'}],
    },
    {
      title: 'It is stored first, as number 58',
      text: 'The chat server saves the message as number 58, together with its send ID. Only after that would it tell Ben, and answer Ana.',
      nodes: {log: {detail: 'up to 58'}},
      messages: [
        {from: 'g7', to: 'chat', label: 'a81f'},
        {from: 'chat', to: 'log', label: '58'},
      ],
    },
    {
      title: 'G7 dies at the worst moment',
      text: 'Two things die with it: the copy for Ben and the answer for Ana. Ben does not know that message 58 exists. Ana does not know that it was saved. And 100,000 phones have lost their connection.',
      nodes: {g7: {look: 'down', detail: ''}, ana: {detail: 'no answer'}},
    },
    {
      title: 'The phones come back one after the other',
      text: 'All at once would be almost five times the busiest normal second. So each phone waits a random time of up to 20 seconds. That makes 5,000 a second, spread over the 59 servers that are left. Ana and Ben both reach G12.',
      nodes: {g12: {detail: '101,695'}},
      messages: [
        {from: 'ana', to: 'g12', label: 'connect'},
        {from: 'ben', to: 'g12', label: 'connect'},
      ],
    },
    {
      title: 'Ben says what he has',
      text: 'The phone of Ben does not ask “what did I miss?”, because no server could know. It says “I have everything up to 57”. The log holds 58, so the answer is easy to find.',
      messages: [
        {from: 'ben', to: 'g12', label: 'have 57'},
        {from: 'g12', to: 'chat', label: 'after 57?'},
      ],
    },
    {
      title: 'Nothing is lost',
      text: 'Message 58 comes out of the log and reaches Ben. His phone saves it, and only then confirms 58. The dead server had no copy that mattered.',
      nodes: {ben: {detail: 'has 58'}},
      messages: [
        {from: 'chat', to: 'g12', label: '58'},
        {from: 'g12', to: 'ben', label: '58'},
      ],
    },
    {
      title: 'Ana sends the same message again',
      text: 'Her phone never got an answer, so it repeats the message with the same send ID, a81f. The log already has a row with this ID and refuses a second one. The chat server looks up the number: 58.',
      nodes: {ana: {detail: 'repeats'}},
      messages: [
        {from: 'ana', to: 'g12', label: 'a81f again'},
        {from: 'g12', to: 'chat', label: 'a81f'},
      ],
    },
    {
      title: 'Nothing is doubled',
      text: 'Ana gets the answer that was lost: “sent, number 58”. If Ben is told about 58 once more, his phone sees that it has 58 and ignores it. The log still ends at 58.',
      nodes: {ana: {detail: 'sent'}},
      messages: [
        {from: 'chat', to: 'g12', label: 'it is 58'},
        {from: 'g12', to: 'ana', label: 'sent, 58'},
      ],
    },
  ],
};
