const EVALUATION_TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJNYXBDbGFpbXMiOnsiYXVkIjoiaHR0cDovLzIwLjI0NC41Ni4xNDQvZXZhbHVhdGlvbi1zZXJ2aWNlIiwiZW1haWwiOiJncmFqcHV0MThmZWJAZ21haWwuY29tIiwiZXhwIjoxNzgwNDc2ODA0LCJpYXQiOjE3ODA0NzU5MDQsImlzcyI6IkFmZm9yZCBNZWRpY2FsIFRlY2hub2xvZ2llcyBQcml2YXRlIExpbWl0ZWQiLCJqdGkiOiIxNzJkNjA2Ni0wNTZlLTQ3NzMtYjRjZC1hN2ExMWI3ZjVkOTMiLCJsb2NhbGUiOiJlbi1JTiIsIm5hbWUiOiJnYXV0YW0gcmFqcHV0Iiwic3ViIjoiNTlmMDZkNzQtZGY5ZS00OTk3LWFmMDAtZDRiY2E2NzliMGU2In0sImVtYWlsIjoiZ3JhanB1dDE4ZmViQGdtYWlsLmNvbSIsIm5hbWUiOiJnYXV0YW0gcmFqcHV0Iiwicm9sbE5vIjoiMjMzMDEwMyIsImFjY2Vzc0NvZGUiOiJud3dzS3giLCJjbGllbnRJRCI6IjU5ZjA2ZDc0LWRmOWUtNDk5Ny1hZjAwLWQ0YmNhNjc5YjBlNiIsImNsaWVudFNlY3JldCI6IkJqRmVXdFdxREFUQlVZbWsifQ.E07vSqussP-lmKd-kfwps1ikc2SxxQxKB02yExgGBpA';

const EVALUATION_BASE_URL = 'http://4.224.186.213/evaluation-service';
const NOTIFICATIONS_URL = `${EVALUATION_BASE_URL}/notifications`;
const POLL_INTERVAL_MS = 7000;

const weightByType = {
  placement: 3,
  result: 2,
  event: 1,
};

function rankNotification(notification) {
  return {
    weight: weightByType[notification.type] || 0,
    timestamp: new Date(notification.timestamp).getTime() || 0,
    id: String(notification.id),
  };
}

function compareNotifications(left, right) {
  const leftRank = rankNotification(left);
  const rightRank = rankNotification(right);

  if (leftRank.weight !== rightRank.weight) {
    return leftRank.weight - rightRank.weight;
  }

  if (leftRank.timestamp !== rightRank.timestamp) {
    return leftRank.timestamp - rightRank.timestamp;
  }

  return leftRank.id.localeCompare(rightRank.id);
}

function sortTopNotifications(notifications) {
  return [...notifications].sort((a, b) => compareNotifications(b, a));
}

function getTop10Notifications(notifications) {
  return sortTopNotifications(notifications).slice(0, 10);
}

class MinHeap {
  constructor(compareFn) {
    this.compareFn = compareFn;
    this.items = [];
  }

  size() {
    return this.items.length;
  }

  peek() {
    return this.items[0];
  }

  push(value) {
    this.items.push(value);
    this.#bubbleUp(this.items.length - 1);
  }

  replaceRoot(value) {
    this.items[0] = value;
    this.#bubbleDown(0);
  }

  toSortedArray() {
    return [...this.items].sort((a, b) => compareNotifications(b, a));
  }

  #bubbleUp(index) {
    while (index > 0) {
      const parentIndex = Math.floor((index - 1) / 2);

      if (this.compareFn(this.items[index], this.items[parentIndex]) >= 0) {
        break;
      }

      [this.items[index], this.items[parentIndex]] = [this.items[parentIndex], this.items[index]];
      index = parentIndex;
    }
  }

  #bubbleDown(index) {
    const lastIndex = this.items.length - 1;

    while (true) {
      const leftIndex = index * 2 + 1;
      const rightIndex = index * 2 + 2;
      let smallestIndex = index;

      if (
        leftIndex <= lastIndex &&
        this.compareFn(this.items[leftIndex], this.items[smallestIndex]) < 0
      ) {
        smallestIndex = leftIndex;
      }

      if (
        rightIndex <= lastIndex &&
        this.compareFn(this.items[rightIndex], this.items[smallestIndex]) < 0
      ) {
        smallestIndex = rightIndex;
      }

      if (smallestIndex === index) {
        break;
      }

      [this.items[index], this.items[smallestIndex]] = [
        this.items[smallestIndex],
        this.items[index],
      ];
      index = smallestIndex;
    }
  }
}

function compareForMinHeap(left, right) {
  const leftRank = rankNotification(left);
  const rightRank = rankNotification(right);

  if (leftRank.weight !== rightRank.weight) {
    return leftRank.weight - rightRank.weight;
  }

  if (leftRank.timestamp !== rightRank.timestamp) {
    return leftRank.timestamp - rightRank.timestamp;
  }

  return leftRank.id.localeCompare(rightRank.id);
}

function createPriorityInbox() {
  const seenIds = new Set();
  const topHeap = new MinHeap(compareForMinHeap);

  function ingest(notification) {
    if (!notification || notification.id === undefined || notification.id === null) {
      return;
    }

    const normalized = {
      id: notification.id,
      type: notification.type,
      timestamp: notification.timestamp,
    };

    if (seenIds.has(String(normalized.id))) {
      return;
    }

    seenIds.add(String(normalized.id));

    if (topHeap.size() < 10) {
      topHeap.push(normalized);
      return;
    }

    if (compareForMinHeap(normalized, topHeap.peek()) > 0) {
      topHeap.replaceRoot(normalized);
    }
  }

  function getTop10() {
    return topHeap.toSortedArray();
  }

  return {
    ingest,
    getTop10,
  };
}

function normalizeNotificationsPayload(payload) {
  if (Array.isArray(payload)) {
    return payload;
  }

  if (payload && Array.isArray(payload.notifications)) {
    return payload.notifications;
  }

  if (payload && Array.isArray(payload.data)) {
    return payload.data;
  }

  return [];
}

async function fetchLiveNotifications() {
  const response = await fetch(NOTIFICATIONS_URL, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${EVALUATION_TOKEN}`,
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Notification fetch failed with status ${response.status}`);
  }

  return response.json();
}

async function startLivePriorityInbox() {
  const inbox = createPriorityInbox();

  console.log(`Connected to evaluation server: ${NOTIFICATIONS_URL}`);
  console.log(`Polling every ${Math.round(POLL_INTERVAL_MS / 1000)} seconds.`);

  const pollOnce = async () => {
    try {
      const payload = await fetchLiveNotifications();
      const notifications = normalizeNotificationsPayload(payload);

      for (const notification of notifications) {
        inbox.ingest(notification);
      }

      console.log('Live top 10 notifications:');
      console.log(inbox.getTop10());
    } catch (error) {
      console.log('Live notification poll failed:', error?.message || error);
    }
  };

  await pollOnce();
  return setInterval(pollOnce, POLL_INTERVAL_MS);
}

if (require.main === module) {
  (async () => {
    try {
      await startLivePriorityInbox();
    } catch (error) {
      console.log('Priority Inbox startup failed:', error?.message || error);
    }
  })();
}

module.exports = {
  getTop10Notifications,
  createPriorityInbox,
  startLivePriorityInbox,
};