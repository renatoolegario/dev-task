import Head from "next/head";
import { Container } from "@mui/material";
import TaskBoard from "../../components/task/TaskBoard";

export default function TaskListPage() {
  return (
    <>
      <Head>
        <title>Tasks - Lista publica</title>
      </Head>

      <Container maxWidth="xl" sx={{ py: 4 }}>
        <TaskBoard isAdminMode={false} />
      </Container>
    </>
  );
}
