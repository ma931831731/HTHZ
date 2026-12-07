import React from "react";
import { Topic } from "../types";
import { TopicCreateView } from "./TopicCreateView";

interface TopicEditViewProps {
  onBack: () => void;
  topic?: Topic | null;
  topicName?: string;
  mode?: "edit" | "convert";
  existingTopics?: Topic[];
  selfUpdatingCount?: number;
  onSaveTopic?: (topic: Topic) => void;
}

export const TopicEditView: React.FC<TopicEditViewProps> = ({
  onBack,
  topic = null,
  mode = "edit",
  existingTopics = [],
  selfUpdatingCount = 0,
  onSaveTopic,
}) => {
  return (
    <TopicCreateView
      onBack={onBack}
      mode={mode}
      initialTopic={topic}
      existingTopics={existingTopics}
      selfUpdatingCount={selfUpdatingCount}
      onSaveTopic={onSaveTopic}
    />
  );
};
