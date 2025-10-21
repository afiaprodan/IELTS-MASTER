"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Progress } from "@/components/ui/progress";
import LoadingScreen from "@/components/LoadingScreen";

export default function PracticeTest({ basePath, module }) {
  const [questions, setQuestions] = useState([]);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState({});
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await api.get(`${basePath}/${module}`);
        setQuestions(res.data || []);
      } catch (e) {
        console.error(e);
      }
    };
    fetch();
  }, [basePath, module]);

  if (!questions.length)
    return <LoadingScreen fullscreen={false} message="Loading questions..." />;

  const q = questions[current];
  const isChoice = q.options && q.options.length;

  const handleAnswer = (val) => {
    setAnswers({ ...answers, [current]: val });
  };

  const handleNext = () => {
    if (current + 1 < questions.length) setCurrent(current + 1);
    else setFinished(true);
  };

  if (finished) {
    const score = questions.reduce(
      (acc, ques, idx) => acc + (answers[idx] === ques.answer ? 1 : 0),
      0
    );
    return (
      <Card className="max-w-xl mx-auto mt-10">
        <CardHeader>
          <CardTitle>Results</CardTitle>
        </CardHeader>
        <CardContent>
          <p>
            You scored {score} out of {questions.length}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="max-w-xl mx-auto mt-10">
      <CardHeader>
        <CardTitle>{`Question ${current + 1}`}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="mb-4">{q.question}</p>
        {isChoice ? (
          <RadioGroup
            onValueChange={handleAnswer}
            value={answers[current] || ""}
          >
            {q.options.map((opt) => (
              <div key={opt} className="flex items-center space-x-2 mb-2">
                <RadioGroupItem value={opt} id={opt} />
                <label htmlFor={opt}>{opt}</label>
              </div>
            ))}
          </RadioGroup>
        ) : (
          <Input
            value={answers[current] || ""}
            onChange={(e) => handleAnswer(e.target.value)}
          />
        )}
        <Progress
          value={((current + 1) / questions.length) * 100}
          className="my-4"
        />
        <Button onClick={handleNext}>
          {current + 1 === questions.length ? "Finish" : "Next"}
        </Button>
      </CardContent>
    </Card>
  );
}
